"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { HudButton } from "@/components/hud";
import { getLines, type Language } from "@/lib/code/highlight";
import { openAnyText } from "@/lib/code/pending";
import { getTool, type ToolId } from "@/lib/code/tools";
import { homeMessages } from "@/lib/i18n/home";
import { LOCALES } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ArrowRight, ClipboardPaste, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export interface PasteExample {
    tool: ToolId;
    source: string;
    result: string;
    language: Language | null;
    /** What the tool found out, such as "1 error fixed". */
    note: string;
    swatches?: string[];
}

const COLORS = {
    key: "text-sy-key",
    str: "text-sy-str",
    num: "text-sy-num",
    kw: "text-sy-kw",
    punct: "text-sy-punct",
    comment: "text-sy-comment",
    err: "text-err",
};

function Code({ text, language }: { text: string; language: Language | null }) {
    return getLines(text, language).map((line, i) => (
        <span key={i} className="flex">
            <span className="w-7 shrink-0 text-tx-3 select-none">{i + 1}</span>
            <span className="min-w-0 break-all whitespace-pre-wrap">
                {line.map(({ text: piece, kind }, j) => (
                    <span key={j} className={kind ? COLORS[kind] : undefined}>
                        {piece}
                    </span>
                ))}
            </span>
        </span>
    ));
}

const STEP_MS = 4500;

/** Text goes in, the right tool opens. The results come from the real tools. */
export function PasteDemo({ examples }: { examples: PasteExample[] }) {
    const { locale } = useAppProvider();
    const t = useText(homeMessages);
    const router = useRouter();
    const ref = useRef<HTMLDivElement>(null);
    const [index, setIndex] = useState(0);
    const [playing, setPlaying] = useState(false);
    const played = useRef(false);

    // Shows each example once, until somebody picks one.
    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => setPlaying(entry.isIntersecting && !played.current && !matchMedia("(prefers-reduced-motion: reduce)").matches),
            { threshold: 0.5 },
        );
        observer.observe(ref.current!);
        return () => observer.disconnect();
    }, []);
    useEffect(() => {
        if (!playing) return;
        const timer = setTimeout(() => {
            const next = (index + 1) % examples.length;
            setIndex(next);
            if (next === 0) {
                played.current = true;
                setPlaying(false);
            }
        }, STEP_MS);
        return () => clearTimeout(timer);
    }, [playing, index, examples.length]);

    const pick = (next: number) => {
        played.current = true;
        setPlaying(false);
        setIndex(next);
    };
    const { tool: id, source, result, language, note, swatches } = examples[index];
    const tool = getTool(id)!;
    const name = tool.name[LOCALES.indexOf(locale)];

    return (
        <div ref={ref} className="reveal mt-9 overflow-clip rounded-md border border-line-2 bg-card lg:mt-14">
            <div role="tablist" aria-label={t.examples} className="no-scrollbar flex overflow-x-auto border-b border-line bg-panel">
                {examples.map((example, i) => {
                    const { icon: Icon, name: title } = getTool(example.tool)!;
                    const active = i === index;
                    return (
                        <button
                            key={example.tool}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-controls="paste-demo"
                            onClick={() => pick(i)}
                            className={cn(
                                "relative flex h-12 flex-1 items-center justify-center gap-2 border-r border-line px-4 text-sm whitespace-nowrap transition-colors last:border-r-0",
                                active ? "bg-card font-medium text-tx" : "text-tx-3 hover:text-tx",
                            )}
                        >
                            <Icon className={cn("size-4", active && "text-acc-tx")} />
                            {title[LOCALES.indexOf(locale)]}
                            {active && (
                                <i
                                    key={String(playing)}
                                    className={cn("absolute inset-x-0 bottom-0 h-0.5 origin-left bg-acc", playing && "animate-[grow_4.5s_linear_both]")}
                                />
                            )}
                        </button>
                    );
                })}
            </div>
            <div id="paste-demo" role="tabpanel" className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="relative border-b border-line p-4 lg:h-88 lg:border-r lg:border-b-0 lg:p-6">
                    <p className="label mb-4 flex items-center gap-2 text-[0.625rem] text-tx-3">
                        <ClipboardPaste className="size-3.5" />
                        {t.youPaste}
                    </p>
                    <div key={id} className="h-40 animate-fade overflow-hidden font-mono text-xs leading-5.5 lg:h-auto lg:text-[0.8125rem]">
                        <Code text={source} language={language} />
                    </div>
                </div>
                <div className="stage relative flex flex-col p-4 lg:h-88 lg:p-6">
                    <div key={id} className="contents">
                        <p className="label mb-4 flex animate-rise flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.625rem] [animation-delay:350ms]">
                            <span className="flex h-6 items-center gap-1.5 bg-act px-2 font-semibold text-on-act">
                                <Sparkles className="size-3.5 text-act-ic" />
                                {name}
                            </span>
                            <span className="text-ok">{note}</span>
                        </p>
                        <div className="h-52 animate-rise overflow-hidden font-mono text-xs leading-5.5 [animation-delay:550ms] lg:h-auto lg:min-h-0 lg:flex-1 lg:text-[0.8125rem]">
                            {swatches && (
                                <span className="mb-4 flex h-14 overflow-hidden rounded-sm">
                                    {swatches.map((hex, i) => (
                                        <i
                                            key={hex}
                                            className="flex-1 origin-bottom animate-[swatch_500ms_var(--ease-out)_both]"
                                            style={{ background: hex, animationDelay: `${600 + i * 45}ms` }}
                                        />
                                    ))}
                                </span>
                            )}
                            <Code text={result} language={language} />
                        </div>
                    </div>
                    <HudButton size="sm" className="mt-4 self-start bg-card" onClick={() => router.push(`/${locale}${openAnyText(source)}`)}>
                        {t.openExample}
                        <ArrowRight className="size-3.5" />
                    </HudButton>
                </div>
            </div>
        </div>
    );
}
