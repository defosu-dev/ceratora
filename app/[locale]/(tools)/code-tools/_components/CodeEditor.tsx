"use client";

import { getLines, type Language, type Mark, type TokenKind } from "@/lib/code/highlight";
import { cn } from "@/lib/utils";
import { type ReactNode, useDeferredValue, useEffect, useMemo, useRef } from "react";

/** Longer texts are shown without colours and line numbers, to stay fast. */
const MAX_LENGTH = 200_000;
const MAX_LINES = 4000;

const TOKEN_COLORS: Record<TokenKind, string> = {
    key: "text-sy-key",
    str: "text-sy-str",
    num: "text-sy-num",
    kw: "text-sy-kw",
    punct: "text-sy-punct",
    comment: "text-sy-comment",
    err: "text-err",
};

export type LineTone = "err" | "ok" | "acc";
const LINE_TONES: Record<LineTone, string> = {
    err: "bg-err/12",
    ok: "bg-ok/12",
    acc: "bg-acc/10",
};

export const MARKS = {
    error: "underline decoration-err decoration-wavy underline-offset-3",
    removed: "rounded-xs bg-err/30",
    added: "rounded-xs bg-ok/30",
    match: "rounded-xs bg-acc/20",
};

const isLong = (text: string) =>
    text.length > MAX_LENGTH || (text.match(/\n/g)?.length ?? 0) > MAX_LINES;

export interface CodeEditorProps {
    value: string;
    /** Without it the text can only be read and copied. */
    onChange?: (value: string) => void;
    /** Changes the text right after a paste, such as to fix it. */
    onPasted?: (value: string) => string;
    label: string;
    language?: Language | null;
    placeholder?: string;
    numbers?: boolean;
    marks?: Mark[];
    lineTones?: Map<number, LineTone>;
    /** Shown in place of the space before a line, such as + and −. */
    lineSigns?: Map<number, string>;
    /** A small window under a line. */
    popover?: { line: number; content: ReactNode } | null;
    /** Scrolls to the line when `key` changes. */
    reveal?: { line: number; key: number } | null;
    className?: string;
}

/**
 * A plain text area over a coloured copy of the same text. The copy sets the
 * height, so the two always scroll together.
 */
export function CodeEditor({
    value,
    onChange,
    onPasted,
    label,
    language = null,
    placeholder,
    numbers = true,
    marks,
    lineTones,
    lineSigns,
    popover,
    reveal,
    className,
}: CodeEditorProps) {
    const rootRef = useRef<HTMLDivElement>(null);
    const textRef = useRef<HTMLPreElement>(null);
    const plain = isLong(value);
    // Colours may lag behind fast typing in long texts, letters may not.
    const deferred = useDeferredValue(language);
    const lines = useMemo(
        () => (plain ? [] : getLines(value, deferred, marks)),
        [value, deferred, marks, plain],
    );

    useEffect(() => {
        if (!reveal) return;
        const line = textRef.current?.children[reveal.line - 1];
        line?.scrollIntoView({ block: "center", behavior: "smooth" });
    }, [reveal]);

    const change = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        const next = event.target.value;
        const isPaste = (event.nativeEvent as InputEvent).inputType === "insertFromPaste";
        onChange?.(isPaste && onPasted ? onPasted(next) : next);
    };
    const shared = {
        "aria-label": label,
        spellCheck: false,
        autoCapitalize: "off",
        autoComplete: "off",
        autoCorrect: "off",
        placeholder,
        value,
    } as const;

    if (plain) {
        return (
            <textarea
                {...shared}
                readOnly={!onChange}
                onChange={change}
                className={cn(
                    "size-full resize-none bg-transparent p-3 font-mono text-base leading-5 text-tx outline-none lg:text-xs",
                    className,
                )}
            />
        );
    }

    // iOS zooms into fields with text under 16px.
    const metrics = "font-mono text-base leading-6 lg:text-xs lg:leading-5";
    const wrapping = "whitespace-pre-wrap [overflow-wrap:anywhere] [tab-size:4]";
    const gutter = `${Math.max(2, String(lines.length).length)}ch`;
    const signs = lineSigns !== undefined;
    const paddingLeft = numbers ? `calc(${gutter} + ${signs ? "2.25rem" : "1.25rem"})` : "0.875rem";

    return (
        <div ref={rootRef} className={cn("relative size-full overflow-auto [scrollbar-width:thin]", className)}>
            {numbers && (
                <i
                    aria-hidden
                    className="absolute top-0 left-0 h-full bg-bg/50"
                    style={{ width: `calc(${gutter} + 0.75rem)` }}
                />
            )}
            <div className="relative min-h-full py-2.5">
                <pre
                    ref={textRef}
                    {...(onChange
                        ? { "aria-hidden": true }
                        : {
                              role: "textbox",
                              "aria-readonly": true,
                              "aria-multiline": true,
                              "aria-label": label,
                              tabIndex: 0,
                              onKeyDown: (e: React.KeyboardEvent) => {
                                  if (!(e.ctrlKey || e.metaKey) || e.code !== "KeyA") return;
                                  e.preventDefault();
                                  getSelection()?.selectAllChildren(textRef.current!);
                              },
                          })}
                    className={cn(metrics, "outline-none", onChange && "pointer-events-none")}
                >
                    {lines.map((pieces, i) => {
                        const tone = lineTones?.get(i + 1);
                        const sign = lineSigns?.get(i + 1);
                        return (
                            <div
                                key={i}
                                className={cn("relative pr-3", wrapping, tone && LINE_TONES[tone])}
                                style={{ paddingLeft }}
                            >
                                {numbers && (
                                    <span
                                        aria-hidden
                                        data-line={i + 1}
                                        className="absolute left-1.5 text-right text-[0.6875rem] text-line-3 select-none before:content-[attr(data-line)]"
                                        style={{ width: gutter }}
                                    />
                                )}
                                {sign && (
                                    <span
                                        aria-hidden
                                        data-sign={sign}
                                        className={cn(
                                            "absolute select-none before:content-[attr(data-sign)]",
                                            tone === "ok" ? "text-ok" : "text-err",
                                        )}
                                        style={{ left: `calc(${gutter} + 1.1rem)` }}
                                    />
                                )}
                                {pieces.map((piece, n) => (
                                    <span
                                        key={n}
                                        className={cn(piece.kind && TOKEN_COLORS[piece.kind], piece.className)}
                                    >
                                        {piece.text}
                                    </span>
                                ))}
                                {pieces.length === 0 && "\n"}
                                {popover?.line === i + 1 && (
                                    <div
                                        className="pointer-events-auto absolute top-full z-10 mt-2 w-75 max-w-[calc(100%-4rem)] font-sans whitespace-normal"
                                        style={{ left: paddingLeft }}
                                    >
                                        {popover.content}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </pre>
                {onChange && (
                    <textarea
                        {...shared}
                        onChange={change}
                        className={cn(
                            "absolute inset-0 size-full resize-none overflow-hidden bg-transparent py-2.5 pr-3 text-transparent caret-acc outline-none placeholder:text-tx-3 selection:bg-acc/30 selection:text-transparent",
                            metrics,
                            wrapping,
                        )}
                        style={{ paddingLeft }}
                    />
                )}
            </div>
        </div>
    );
}
