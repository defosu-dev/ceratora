"use client";

import { Kbd } from "@/components/hud";
import { CODE_TOOLS, getToolNumber } from "@/lib/code/tools";
import { LOCALES } from "@/lib/i18n";
import { shellMessages } from "@/lib/i18n/shell";
import { cn } from "@/lib/utils";
import { ArrowRight, type LucideIcon, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { isGoal, startGoal } from "../(tools)/image-tools/_components/uiState";
import { useAppProvider } from "./AppProvider";
import { IMAGE_ROWS } from "./toolRows";
import { useText } from "./useText";

/** Other words people type for the image tools. */
const IMAGE_KEYWORDS: Record<string, string> = {
    convert: "heic avif gif svg jpeg конвертація перетворити формат преобразовать",
    compress: "size kb optimize зменшити вага кб оптимізувати уменьшить вес оптимизировать",
    resize: "scale crop cut ширина висота кадр масштаб высота",
    rename: "name назва ім'я имя название",
    corners: "radius round радіус круглі круглые радиус",
    background: "transparent cutout вирізати прозорий прозрачный вырезать",
    draw: "text arrow line eraser brush підпис стрілка пензель гумка ластик подпись стрелка кисть",
};

interface Hit {
    href: string;
    num: string;
    icon: LucideIcon;
    name: string;
    summary: string;
    haystack: string;
}

/** A search box over the tools. Ctrl K focuses it when `shortcut` is set. */
export function ToolSearch({
    shortcut,
    withImages,
    onPick,
    placeholder,
    className,
}: {
    shortcut?: boolean;
    withImages?: boolean;
    onPick?: () => void;
    placeholder?: string;
    className?: string;
}) {
    const { locale } = useAppProvider();
    const t = useText(shellMessages);
    const router = useRouter();
    const id = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);

    useEffect(() => {
        if (!shortcut) return;
        const onKey = (e: globalThis.KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") {
                e.preventDefault();
                inputRef.current?.focus();
                inputRef.current?.select();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [shortcut]);

    const index = LOCALES.indexOf(locale);
    const all: Hit[] = CODE_TOOLS.map((tool) => ({
        href: `/${locale}/code-tools/${tool.id}`,
        num: getToolNumber(tool.id),
        icon: tool.icon,
        name: tool.name[index],
        summary: tool.summary[index],
        haystack: [...tool.name, ...tool.summary, tool.keywords]
            .join(" ")
            .toLowerCase(),
    }));
    if (withImages) {
        all.unshift(
            ...IMAGE_ROWS.map(({ path, icon, title, hint }) => ({
                href: `/${locale}${path}`,
                num: "",
                icon,
                name: title[index],
                summary: hint[index],
                haystack: [...shellMessages.images, ...title, ...hint, IMAGE_KEYWORDS[path.split("#")[1]]].join(" ").toLowerCase(),
            })),
        );
    }
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = all.filter((hit) =>
        words.every((word) => hit.haystack.includes(word)),
    );
    const current = Math.min(active, Math.max(0, hits.length - 1));

    const go = (hit: Hit) => {
        setOpen(false);
        setQuery("");
        inputRef.current?.blur();
        onPick?.();
        // The address alone isn't enough when the editor is already open.
        const goal = hit.href.split("#")[1] ?? "";
        if (isGoal(goal)) startGoal(goal);
        router.push(hit.href);
    };

    const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive((current + step + hits.length) % (hits.length || 1));
        } else if (e.key === "Enter" && hits[current]) {
            e.preventDefault();
            go(hits[current]);
        } else if (e.key === "Escape") {
            e.stopPropagation();
            setOpen(false);
            inputRef.current?.blur();
        }
    };

    return (
        <div className={cn("relative", className)}>
            <label className="flex h-7 items-center gap-2 border border-line-2 bg-card px-2.5 transition-colors focus-within:border-acc">
                <Search className="size-3.5 shrink-0 text-tx-3" />
                <input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={id}
                    aria-activedescendant={
                        open && hits[current] ? `${id}-${current}` : undefined
                    }
                    aria-label={t.findTool}
                    placeholder={placeholder ?? t.findTool}
                    autoComplete="off"
                    spellCheck={false}
                    value={query}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setOpen(false)}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setActive(0);
                        setOpen(true);
                    }}
                    onKeyDown={onKeyDown}
                    className="w-full min-w-0 bg-transparent text-xs outline-none placeholder:text-tx-3"
                />
                {shortcut && (
                    <span className="hidden lg:inline">
                        <Kbd>Ctrl K</Kbd>
                    </span>
                )}
            </label>
            {open && (
                <ul
                    id={id}
                    role="listbox"
                    aria-label={t.findTool}
                    className="absolute inset-x-0 top-full z-50 mt-1 max-h-96 animate-fade overflow-y-auto border border-line-2 bg-card p-1 shadow-float"
                >
                    {hits.map((hit, i) => (
                        <li
                            key={hit.href}
                            id={`${id}-${i}`}
                            role="option"
                            aria-selected={i === current}
                            // Keep focus in the input so the click isn't lost.
                            onMouseDown={(e) => e.preventDefault()}
                            onMouseEnter={() => setActive(i)}
                            onClick={() => go(hit)}
                            className={cn(
                                "flex cursor-pointer items-center gap-2.5 px-2 py-1.5",
                                i === current && "bg-raise",
                            )}
                        >
                            {!withImages && (
                                <span className="label w-4.5 text-[0.625rem] text-tx-3">
                                    {hit.num}
                                </span>
                            )}
                            <hit.icon className="size-4 shrink-0 text-tx-2" />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm">
                                    {hit.name}
                                </span>
                                <span className="block truncate text-xs text-tx-3">
                                    {hit.summary}
                                </span>
                            </span>
                            {i === current && (
                                <ArrowRight className="size-4 shrink-0 text-acc-tx" />
                            )}
                        </li>
                    ))}
                    {hits.length === 0 && (
                        <li className="px-2 py-3 text-xs text-tx-3">
                            {t.nothingFound}
                        </li>
                    )}
                </ul>
            )}
        </div>
    );
}
