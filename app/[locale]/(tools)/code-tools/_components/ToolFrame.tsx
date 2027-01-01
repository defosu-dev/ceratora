"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { Kbd, Meter, Section, Segmented, Tag, type Tone } from "@/components/hud";
import { useRecent } from "@/lib/code/store";
import { getTool, type ToolId } from "@/lib/code/tools";
import { LOCALES } from "@/lib/i18n";
import { codeMessages } from "@/lib/i18n/code";
import { cn } from "@/lib/utils";
import {
    AppWindow,
    ArrowRight,
    Binary,
    BookMarked,
    Braces,
    CircleCheck,
    Clock,
    Database,
    FileDown,
    Files,
    Flag,
    Globe,
    ImageIcon,
    Indent,
    KeyRound,
    Link2,
    type LucideIcon,
    Minimize2,
    Paintbrush,
    PaintBucket,
    Palette,
    Replace,
    Ruler,
    Scale,
    ShieldCheck,
    SlidersHorizontal,
    Sparkles,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { useInputHandler } from "./CodeShell";
import { RecentTray } from "./RecentTray";
import { ToolPicker } from "./ToolIndex";

export interface Mode<M extends string> {
    id: M;
    icon: LucideIcon;
    label: string;
    hint: string;
}

const SECTION_ICONS = {
    apps: AppWindow,
    background: PaintBucket,
    browsers: Globe,
    clean: Sparkles,
    color: Palette,
    colors: Palette,
    common: BookMarked,
    compare: Scale,
    dialect: Database,
    export: FileDown,
    files: Files,
    flags: Flag,
    hmac: KeyRound,
    image: ImageIcon,
    indent: Indent,
    minify: Minimize2,
    options: SlidersHorizontal,
    output: Binary,
    recolor: Paintbrush,
    replace: Replace,
    scope: Link2,
    size: Ruler,
    slug: Link2,
    variable: Braces,
    verify: ShieldCheck,
    zone: Clock,
} satisfies Record<string, LucideIcon>;

export interface FrameSection {
    id: keyof typeof SECTION_ICONS;
    title: string;
    /** Shown while the section is closed. */
    value?: string;
    accent?: boolean;
    body: ReactNode;
}

export interface Summary {
    label: string;
    value: string;
    hint?: ReactNode;
    tag?: { tone: Tone; text: string };
    meter?: { value: number; tone: Tone };
    tone?: "err";
}

export interface Readout {
    before: [label: string, value: string];
    after?: [label: string, value: string];
    tag?: { tone: Tone; text: string };
    tone?: "err";
    hint?: { text: string; key?: string };
}

function ModeTiles<M extends string>({
    modes,
    mode,
    onMode,
}: {
    modes: Mode<M>[];
    mode: M;
    onMode: (mode: M) => void;
}) {
    const t = useText(codeMessages);
    return (
        <div
            role="radiogroup"
            aria-label={t.mode}
            className="hidden gap-2 lg:grid"
            style={{ gridTemplateColumns: `repeat(${modes.length}, minmax(0, 1fr))` }}
        >
            {modes.map(({ id, icon: Icon, label, hint }) => {
                const active = id === mode;
                return (
                    <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onMode(id)}
                        className={cn(
                            "relative flex h-19.5 min-w-0 flex-col justify-between rounded-md border p-3 text-left transition-[background-color,border-color,transform] duration-160 ease-out active:scale-98",
                            active ? "border-act bg-act text-on-act" : "border-line-2 bg-card hover:border-line-3",
                        )}
                    >
                        <Icon className={cn("size-4.5", active ? "text-act-ic" : "text-tx-2")} />
                        <span>
                            <span className="block truncate text-sm font-medium">{label}</span>
                            <span className={cn("label block truncate text-[0.5625rem]", active ? "opacity-80" : "text-tx-3")}>
                                {hint}
                            </span>
                        </span>
                        {active && <CircleCheck className="absolute top-3 right-3 size-4.5" />}
                    </button>
                );
            })}
        </div>
    );
}

export function ReadoutRow({ before, after, tag, tone, hint }: Readout) {
    const pair = ([label, value]: [string, string], isAfter: boolean) => (
        <div className="min-w-0">
            <p className={cn("label text-[0.625rem]", isAfter && tone === "err" ? "text-err" : "text-tx-3")}>{label}</p>
            <p className={cn("truncate font-mono text-[0.8125rem]", !isAfter ? "text-tx-2" : tone === "err" ? "text-err" : "font-medium")}>
                {value}
            </p>
        </div>
    );
    return (
        <div className="mt-3 flex min-h-10 items-end justify-between gap-4 lg:mt-5">
            <div className="flex min-w-0 items-end gap-3">
                {pair(before, false)}
                {after && (
                    <>
                        <ArrowRight className="mb-0.5 size-4 shrink-0 text-tx-3" />
                        {pair(after, true)}
                    </>
                )}
                {tag && <Tag tone={tag.tone}>{tag.text}</Tag>}
            </div>
            {hint && (
                <p className="hidden h-7.5 shrink-0 items-center gap-2 rounded-sm border border-line-2 bg-card px-2.5 text-xs text-tx-2 xl:flex">
                    {hint.text}
                    {hint.key && <Kbd>{hint.key}</Kbd>}
                </p>
            )}
        </div>
    );
}

export function SummaryCard({ summary, children }: { summary: Summary; children: ReactNode }) {
    const { label, value, hint, tag, meter, tone } = summary;
    return (
        <div className="shrink-0 border-t border-line bg-panel px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:border-t-0 lg:border-l lg:px-5">
            <div className="mb-3 lg:mb-3.5 lg:rounded-md lg:border lg:border-line-2 lg:bg-card lg:px-4 lg:py-3">
                <p className="label hidden text-[0.625rem] text-tx-3 lg:block">{label}</p>
                <div className="flex items-center justify-between gap-3">
                    <p
                        aria-live="polite"
                        className={cn("truncate font-mono text-lg font-medium lg:text-[1.75rem] lg:leading-10", tone === "err" && "text-err")}
                    >
                        {value}
                    </p>
                    {tag && <Tag tone={tag.tone}>{tag.text}</Tag>}
                </div>
                <p className="truncate font-mono text-[0.6875rem] text-tx-3 lg:text-xs">{hint}</p>
                {meter && <Meter className="mt-2 hidden h-1 lg:block" value={meter.value} tone={meter.tone} />}
            </div>
            <div className="flex gap-2.5 [&>*]:min-w-0 [&>*]:flex-1 [&>*]:px-2 [&>*]:text-[0.6875rem]">{children}</div>
        </div>
    );
}

/** The common layout of every code tool. */
export function ToolFrame<M extends string>({
    tool: id,
    modes,
    mode,
    onMode,
    sections,
    summary,
    buttons,
    readout,
    recent,
    onText,
    onFile,
    children,
}: {
    tool: ToolId;
    modes: Mode<M>[];
    mode: M;
    onMode: (mode: M) => void;
    sections: FrameSection[];
    summary: Summary;
    buttons: ReactNode;
    readout?: Readout;
    /** What to write in the recent list; no info means nothing to save yet. */
    recent: { title: string; info: string | null };
    /** A text pasted outside a field, or from a dropped file. */
    onText: (text: string, fileName?: string) => void;
    /** For tools that take any file, not only text. */
    onFile?: (file: File) => void;
    children: ReactNode;
}) {
    const { locale } = useAppProvider();
    const t = useText(codeMessages);
    const tool = getTool(id)!;
    const language = LOCALES.indexOf(locale);
    const [open, setOpen] = useState<string | null>(sections[0]?.id ?? null);
    const [openMode, setOpenMode] = useState(mode);
    if (openMode !== mode) {
        setOpenMode(mode);
        setOpen(sections[0]?.id ?? null);
    }
    useInputHandler(onText, onFile);
    useRecent(id, recent.title, recent.info);

    return (
        <div className="flex h-full min-w-0 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_23.25rem] lg:grid-rows-[minmax(0,1fr)_auto]">
            <div className="min-h-0 flex-1 overflow-y-auto lg:contents">
                <div className="flex min-w-0 flex-col lg:row-span-2 lg:min-h-0">
                    <div className="stage flex min-h-0 flex-1 flex-col px-4 pt-3 pb-4 lg:overflow-y-auto lg:px-8 lg:pt-6 lg:pb-5">
                        <div className="mb-3 flex gap-2 lg:hidden">
                            <ToolPicker active={id} />
                            {modes.length > 1 && (
                                <Segmented
                                    label={t.mode}
                                    value={mode}
                                    onChange={onMode}
                                    options={modes.map(({ id: value, label }) => ({ value, label }))}
                                    className="grid shrink-0 auto-cols-fr grid-flow-col [&_button]:h-full [&_button]:px-2"
                                />
                            )}
                        </div>
                        <div className="mb-4 hidden items-baseline gap-3 lg:flex">
                            <h1 className="label font-semibold text-acc-tx">{tool.name[language]}</h1>
                            <p className="text-xs text-tx-3">{tool.summary[language]}</p>
                        </div>
                        {children}
                        {readout && <ReadoutRow {...readout} />}
                    </div>
                    <RecentTray active={id} className="hidden lg:block" />
                </div>
                <aside className="min-h-0 bg-panel px-4 pt-1 pb-3 lg:overflow-y-auto lg:border-l lg:border-line lg:px-5 lg:pt-3 lg:[scrollbar-width:thin]">
                    <div className="mb-3 hidden h-7 items-center gap-2 lg:flex">
                        <h2 className="label font-semibold">{t.tool}</h2>
                        <span className="text-xs font-medium text-acc-tx">{tool.name[language]}</span>
                    </div>
                    <ModeTiles modes={modes} mode={mode} onMode={onMode} />
                    <div className="lg:mt-3">
                        {sections.map((section) => (
                            <Section
                                key={section.id}
                                icon={SECTION_ICONS[section.id]}
                                title={section.title}
                                value={section.value}
                                accent={section.accent}
                                open={open === section.id}
                                onToggle={() => setOpen(open === section.id ? null : section.id)}
                            >
                                {section.body}
                            </Section>
                        ))}
                    </div>
                </aside>
            </div>
            <SummaryCard summary={summary}>{buttons}</SummaryCard>
        </div>
    );
}
