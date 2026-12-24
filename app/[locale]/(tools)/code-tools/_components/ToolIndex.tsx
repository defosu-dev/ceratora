"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { ToolSearch } from "@/app/[locale]/_components/ToolSearch";
import { useText } from "@/app/[locale]/_components/useText";
import { CODE_TOOLS, getToolNumber, TOOL_GROUPS, type ToolId } from "@/lib/code/tools";
import { LOCALES } from "@/lib/i18n";
import { codeMessages } from "@/lib/i18n/code";
import { shellMessages } from "@/lib/i18n/shell";
import { cn } from "@/lib/utils";
import { ChevronDown, ClipboardPaste, type LucideIcon, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";

function IndexLink({
    href,
    num,
    icon: Icon,
    name,
    active,
    boxed,
    onClick,
}: {
    href: string;
    num: string;
    icon: LucideIcon;
    name: string;
    active: boolean;
    boxed?: boolean;
    onClick?: () => void;
}) {
    return (
        <Link
            href={href}
            aria-current={active ? "page" : undefined}
            onClick={onClick}
            className={cn(
                "flex items-center gap-3 rounded-sm px-2.5 text-[0.8125rem] transition-colors",
                boxed ? "h-10 border" : "h-8",
                active
                    ? "border-act bg-act font-medium text-on-act"
                    : cn("text-tx-2 hover:bg-raise hover:text-tx", boxed && "border-line-2 bg-card"),
            )}
        >
            <span className={cn("label w-3.5 text-[0.5625rem]", active ? "text-on-act" : "text-tx-3")}>{num}</span>
            <Icon className={cn("size-4 shrink-0", active && "text-act-ic")} />
            <span className="truncate">{name}</span>
        </Link>
    );
}

function IndexGroups({ active, boxed, onPick }: { active: ToolId | null; boxed?: boolean; onPick?: () => void }) {
    const { locale } = useAppProvider();
    const language = LOCALES.indexOf(locale);
    return TOOL_GROUPS.map((group) => (
        <div key={group.id} className="mt-2.5">
            <h2 className="label mb-1.5 flex items-center gap-2 px-2.5 text-[0.625rem] text-tx-3 after:h-px after:flex-1 after:bg-line">
                {group.name[language]}
            </h2>
            <ul className={boxed ? "grid grid-cols-2 gap-2" : "space-y-0.5"}>
                {CODE_TOOLS.filter((tool) => tool.group === group.id).map((tool) => (
                    <li key={tool.id}>
                        <IndexLink
                            href={`/${locale}/code-tools/${tool.id}`}
                            num={getToolNumber(tool.id)}
                            icon={tool.icon}
                            name={tool.name[language]}
                            active={tool.id === active}
                            boxed={boxed}
                            onClick={onPick}
                        />
                    </li>
                ))}
            </ul>
        </div>
    ));
}

/** The list of tools on the left of wide screens. */
export function ToolIndex({ active }: { active: ToolId | null }) {
    const { locale } = useAppProvider();
    const t = useText(codeMessages);
    return (
        <nav
            aria-label={t.tools}
            className="hidden overflow-y-auto border-r border-line bg-bg px-3 pt-4 pb-6 [scrollbar-width:thin] lg:block"
        >
            <IndexLink
                href={`/${locale}/code-tools`}
                num="00"
                icon={ClipboardPaste}
                name={t.smartPaste}
                active={active === null}
            />
            <IndexGroups active={active} />
        </nav>
    );
}

/** The button with the current tool and the full list, for small screens. */
export function ToolPicker({ active }: { active: ToolId }) {
    const { locale } = useAppProvider();
    const t = useText(codeMessages);
    const shell = useText(shellMessages);
    const dialog = useRef<HTMLDialogElement>(null);
    const tool = CODE_TOOLS.find(({ id }) => id === active)!;
    const close = () => dialog.current?.close();
    // Moving to another tool keeps this component, so close by hand.
    useEffect(close, [active]);
    return (
        <>
            <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => dialog.current?.showModal()}
                className="flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-sm border border-line-2 bg-card px-3 text-[0.8125rem] font-medium"
            >
                <tool.icon className="size-4 shrink-0 text-acc-tx" />
                <span className="truncate">{tool.name[LOCALES.indexOf(locale)]}</span>
                <ChevronDown className="ml-auto size-4 shrink-0 text-tx-3" />
            </button>
            <dialog
                ref={dialog}
                aria-label={t.tools}
                className="m-0 h-dvh max-h-none w-full max-w-none bg-panel p-4 text-tx backdrop:bg-black/60 open:animate-fade"
            >
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="label font-semibold">{t.tools}</h2>
                    <button type="button" aria-label={shell.close} onClick={close} className="flex size-10 items-center justify-center text-tx-2">
                        <X className="size-5" />
                    </button>
                </div>
                <ToolSearch onPick={close} className="w-full" />
                <div className="mt-4">
                    <IndexLink
                        href={`/${locale}/code-tools`}
                        num="00"
                        icon={ClipboardPaste}
                        name={t.smartPaste}
                        active={false}
                        boxed
                        onClick={close}
                    />
                </div>
                <IndexGroups active={active} boxed onPick={close} />
            </dialog>
        </>
    );
}
