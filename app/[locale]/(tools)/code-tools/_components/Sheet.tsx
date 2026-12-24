"use client";

import { Brackets } from "@/components/hud";
import { cn } from "@/lib/utils";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { type ReactNode, useState } from "react";

/** A small icon button in the head of a sheet. */
export function SheetButton({
    icon: Icon,
    label,
    onClick,
    disabled,
    active,
}: {
    icon: LucideIcon;
    label: string;
    onClick: () => void;
    disabled?: boolean;
    active?: boolean;
}) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                "flex size-8 items-center justify-center text-tx-2 transition-colors hover:text-tx disabled:opacity-35 lg:size-7",
                active && "text-acc-tx",
            )}
        >
            <Icon className="size-3.5" />
        </button>
    );
}

/** A framed work area with a head: "IN  paste.json · 1 line". */
export function Sheet({
    tag,
    meta,
    actions,
    focus,
    error,
    children,
    className,
    bodyClassName,
}: {
    tag: string;
    meta?: ReactNode;
    actions?: ReactNode;
    /** The sheet with the result. */
    focus?: boolean;
    error?: boolean;
    children: ReactNode;
    className?: string;
    bodyClassName?: string;
}) {
    return (
        <section
            aria-label={tag}
            className={cn(
                "relative flex min-h-0 min-w-0 flex-col rounded-md border bg-panel shadow-float",
                error ? "border-err/60" : focus ? "border-acc/55" : "border-line-2",
                className,
            )}
        >
            {(focus || error) && (
                <Brackets size={8} offset={5} className={cn("z-10", error && "text-err")} />
            )}
            <header className="flex h-10 shrink-0 items-center gap-2.5 rounded-t-md border-b border-line-2 bg-card pr-1.5 pl-3.5">
                <h2 className={cn("label shrink-0 text-[0.625rem] font-semibold", focus ? "text-acc-tx" : "text-tx-3")}>
                    {tag}
                </h2>
                <p className="min-w-0 flex-1 truncate font-mono text-xs text-tx-2">{meta}</p>
                <div className="flex shrink-0">{actions}</div>
            </header>
            <div className={cn("relative min-h-0 flex-1 overflow-hidden rounded-b-md", bodyClassName)}>
                {children}
            </div>
        </section>
    );
}

/** Two sheets side by side; on small screens, one at a time with tabs. */
export function SplitPanes({
    first,
    second,
    tabs,
    chip,
    showSecond,
}: {
    first: ReactNode;
    second: ReactNode;
    tabs: [string, string];
    /** What happens between the sheets, such as "2 sp". */
    chip?: string;
    /** Whether small screens start with the second sheet. */
    showSecond: boolean;
}) {
    const [picked, setPicked] = useState<0 | 1 | null>(null);
    const [wasSecond, setWasSecond] = useState(showSecond);
    if (wasSecond !== showSecond) {
        // A result or a problem has appeared: go to where it is.
        setWasSecond(showSecond);
        setPicked(null);
    }
    const shown = picked ?? (showSecond ? 1 : 0);
    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div role="tablist" className="mb-2.5 grid grid-cols-2 border border-line-2 lg:hidden">
                {tabs.map((tab, i) => (
                    <button
                        key={i}
                        type="button"
                        role="tab"
                        aria-selected={shown === i}
                        onClick={() => setPicked(i as 0 | 1)}
                        className={cn(
                            "label h-9 truncate px-3 text-left",
                            shown === i ? "bg-raise text-tx shadow-[inset_0_2px_0_var(--acc)]" : "text-tx-3",
                        )}
                    >
                        {tab}
                    </button>
                ))}
            </div>
            <div className="relative grid min-h-0 flex-1 lg:grid-cols-2 lg:gap-4">
                {[first, second].map((pane, i) => (
                    <div
                        key={i}
                        className={cn(
                            "min-h-0 min-w-0 [&>section]:h-[46dvh] lg:grid lg:[&>section]:h-auto",
                            shown === i ? "block" : "hidden",
                        )}
                    >
                        {pane}
                    </div>
                ))}
                {chip && (
                    <span className="label absolute top-1/2 left-1/2 z-10 hidden h-7 -translate-1/2 items-center gap-1.5 rounded-full border border-acc/50 bg-raise px-2.5 text-[0.5625rem] font-semibold text-acc-tx lg:flex">
                        <ArrowRight className="size-3.5" />
                        {chip}
                    </span>
                )}
            </div>
        </div>
    );
}
