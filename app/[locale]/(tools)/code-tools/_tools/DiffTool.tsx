"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { Field, HudButton, Label } from "@/components/hud";
import { countRows, type DiffRow, getDiff, getPatch, type Range, splitLines } from "@/lib/code/diff";
import type { Mark } from "@/lib/code/highlight";
import { openText, setText, useToolSettings, useToolText } from "@/lib/code/store";
import { countLines } from "@/lib/code/text";
import { downloadText } from "@/lib/files";
import { format, plural } from "@/lib/i18n";
import { codeMessages, diffMessages } from "@/lib/i18n/code";
import { cn } from "@/lib/utils";
import { ArrowLeftRight, Columns2, Copy, Download, Rows2 } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { CodeEditor, type LineTone, MARKS } from "../_components/CodeEditor";
import { InputActions } from "../_components/parts";
import { Sheet } from "../_components/Sheet";
import { Switch } from "../_components/Switch";
import { ToolFrame } from "../_components/ToolFrame";

const DEFAULTS = {
    mode: "split" as "split" | "inline",
    ignoreSpace: false,
    ignoreCase: false,
    words: true,
    fileName: "file.txt",
};

/** Colours, signs and marked words of one side. */
function useSide(rows: DiffRow[], text: string, side: "before" | "after") {
    return useMemo(() => {
        const tone: LineTone = side === "before" ? "err" : "ok";
        const tones = new Map<number, LineTone>();
        const signs = new Map<number, string>();
        const marks: Mark[] = [];
        const starts: number[] = [0];
        for (const line of text.split("\n")) starts.push(starts.at(-1)! + line.length + 1);
        for (const row of rows) {
            const line = row[side];
            if (row.kind === "same" || line === null) continue;
            tones.set(line, tone);
            signs.set(line, side === "before" ? "−" : "+");
            for (const range of side === "before" ? row.beforeRanges : row.afterRanges) {
                marks.push({
                    start: starts[line - 1] + range.start,
                    end: starts[line - 1] + range.end,
                    className: side === "before" ? MARKS.removed : MARKS.added,
                });
            }
        }
        return { tones, signs, marks };
    }, [rows, text, side]);
}

function MarkedLine({ text, ranges, className }: { text: string; ranges: Range[]; className: string }) {
    const parts: React.ReactNode[] = [];
    let position = 0;
    ranges.forEach(({ start, end }, i) => {
        parts.push(text.slice(position, start), <span key={i} className={className}>{text.slice(start, end)}</span>);
        position = end;
    });
    return <>{parts}{text.slice(position) || (parts.length === 0 && " ")}</>;
}

const INLINE_LIMIT = 3000;

function InlineView({ rows, before, after }: { rows: DiffRow[]; before: string; after: string }) {
    const old = splitLines(before);
    const fresh = splitLines(after);
    const lines: React.ReactNode[] = [];
    const add = (row: DiffRow, side: "before" | "after") => {
        const number = row[side];
        if (number === null) return;
        const isSame = row.kind === "same";
        const isBefore = side === "before";
        lines.push(
            <div key={lines.length} data-changed={isSame ? undefined : ""} className={cn("flex", !isSame && (isBefore ? "bg-err/12" : "bg-ok/12"))}>
                <span className="w-9 shrink-0 pr-1.5 text-right text-[0.6875rem] text-line-3 select-none">{isSame || isBefore ? row.before : ""}</span>
                <span className="w-9 shrink-0 pr-1.5 text-right text-[0.6875rem] text-line-3 select-none">{isSame || !isBefore ? row.after : ""}</span>
                <span className={cn("w-4 shrink-0 select-none", isBefore ? "text-err" : "text-ok")}>{isSame ? "" : isBefore ? "−" : "+"}</span>
                <span className="min-w-0 flex-1 pr-3 whitespace-pre-wrap [overflow-wrap:anywhere]">
                    <MarkedLine
                        text={(isBefore ? old : fresh)[number - 1]}
                        ranges={isBefore ? row.beforeRanges : row.afterRanges}
                        className={isBefore ? MARKS.removed : MARKS.added}
                    />
                </span>
            </div>,
        );
    };
    for (let i = 0; i < rows.length && lines.length < INLINE_LIMIT; i++) {
        if (rows[i].kind === "same") {
            add(rows[i], "after");
            continue;
        }
        // Everything removed in a block goes above everything added.
        let end = i;
        while (end < rows.length && rows[end].kind !== "same") end++;
        for (let n = i; n < end; n++) add(rows[n], "before");
        for (let n = i; n < end; n++) add(rows[n], "after");
        i = end - 1;
    }
    return <div className="size-full overflow-auto py-2.5 font-mono text-xs leading-5">{lines}</div>;
}

export function DiffTool() {
    const { locale } = useAppProvider();
    const code = useText(codeMessages);
    const t = useText(diffMessages);
    const copy = useCopy();
    const [before, setBefore] = useToolText("diff", "before");
    const [after, setAfter] = useToolText("diff", "after");
    const [settings, setSettings] = useToolSettings("diff", DEFAULTS);
    const { mode, ignoreSpace, ignoreCase, words, fileName } = settings;
    const [reveal, setReveal] = useState<{ row: number; key: number } | null>(null);

    const shownBefore = useDeferredValue(before);
    const shownAfter = useDeferredValue(after);
    const hasBoth = shownBefore !== "" && shownAfter !== "";
    const rows = useMemo(
        () => (hasBoth ? getDiff(shownBefore, shownAfter, { ignoreSpace, ignoreCase, words }) : []),
        [hasBoth, shownBefore, shownAfter, ignoreSpace, ignoreCase, words],
    );
    // Marks only fit the text they were made for.
    const isFresh = shownBefore === before && shownAfter === after;
    const left = useSide(rows, shownBefore, "before");
    const right = useSide(rows, shownAfter, "after");
    const changed = countRows(rows, "changed");
    const added = countRows(rows, "added");
    const removed = countRows(rows, "removed");
    const total = changed + added + removed;
    const patch = () => getPatch(before, after, fileName.trim() || "file.txt");

    /** Rows where a block of changes starts. */
    const blocks = useMemo(
        () => rows.flatMap((row, i) => (row.kind !== "same" && (i === 0 || rows[i - 1].kind === "same") ? [i] : [])),
        [rows],
    );
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!e.altKey || (e.key !== "ArrowDown" && e.key !== "ArrowUp") || blocks.length === 0) return;
            e.preventDefault();
            setReveal((current) => {
                const row = current?.row ?? -1;
                const next =
                    e.key === "ArrowDown"
                        ? (blocks.find((block) => block > row) ?? blocks[0])
                        : (blocks.findLast((block) => block < row) ?? blocks.at(-1)!);
                return { row: next, key: Date.now() };
            });
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [blocks]);
    const getReveal = (side: "before" | "after") => {
        const line = reveal && rows[reveal.row]?.[side];
        return line ? { line, key: reveal.key } : null;
    };
    const leftReveal = useMemo(() => getReveal("before"), [reveal]); // eslint-disable-line react-hooks/exhaustive-deps
    const rightReveal = useMemo(() => getReveal("after"), [reveal]); // eslint-disable-line react-hooks/exhaustive-deps

    const receive = (value: string) => {
        if (before === "" || after !== "") openText("diff", { before: value, after: before === "" ? after : "" });
        else setText("diff", value, "after");
    };
    const lineText = (text: string) => (text ? plural(locale, countLines(text), code.lineCount) : code.empty);
    const parts = [
        changed > 0 && format(t.changed, { n: changed }),
        added > 0 && format(t.added, { n: added }),
        removed > 0 && format(t.removed, { n: removed }),
    ].filter(Boolean);

    return (
        <ToolFrame
            tool="diff"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "split", icon: Columns2, label: t.split, hint: t.splitHint },
                { id: "inline", icon: Rows2, label: t.inline, hint: t.inlineHint },
            ]}
            onText={receive}
            recent={{ title: fileName === DEFAULTS.fileName ? t.compare.toLowerCase() : fileName, info: hasBoth ? parts.join(" · ") || t.noChanges : null }}
            sections={[
                {
                    id: "compare",
                    title: t.compare,
                    value: ignoreSpace ? t.ignoreSpace : undefined,
                    accent: true,
                    body: (
                        <>
                            <Switch label={t.ignoreSpace} hint={t.ignoreSpaceHint} checked={ignoreSpace} onChange={(next) => setSettings({ ignoreSpace: next })} />
                            <Switch label={t.ignoreCase} hint={t.ignoreCaseHint} checked={ignoreCase} onChange={(next) => setSettings({ ignoreCase: next })} />
                            <Switch label={t.words} hint={t.wordsHint} checked={words} onChange={(next) => setSettings({ words: next })} />
                            <HudButton
                                kind="dashed"
                                icon={ArrowLeftRight}
                                className="w-full"
                                onClick={() => {
                                    setBefore(after);
                                    setAfter(before);
                                }}
                            >
                                {t.swap}
                            </HudButton>
                        </>
                    ),
                },
                {
                    id: "export",
                    title: code.export,
                    value: ".patch",
                    accent: true,
                    body: (
                        <div>
                            <Label>{code.fileName}</Label>
                            <Field label={code.fileName} value={fileName} onChange={(e) => setSettings({ fileName: e.target.value })} />
                            <HudButton
                                icon={Download}
                                disabled={total === 0}
                                className="mt-2.5 w-full"
                                onClick={() => downloadText(patch(), `${fileName.trim() || "file.txt"}.patch`)}
                            >
                                {code.download} .patch
                            </HudButton>
                            <p className="mt-2 text-xs text-tx-3">{t.copied}</p>
                        </div>
                    ),
                },
            ]}
            summary={{
                label: t.changes,
                value: !hasBoth ? "–" : total === 0 ? t.noChanges : plural(locale, total, code.lineCount),
                hint: hasBoth ? parts.join(" · ") : code.waiting,
                meter: { value: rows.length > 0 ? total / rows.length : 0, tone: "acc" },
            }}
            buttons={
                <HudButton kind="primary" size="lg" icon={Copy} disabled={total === 0} onClick={() => copy(patch())}>
                    {t.copyPatch}
                </HudButton>
            }
            readout={{
                before: [t.changes, hasBoth ? parts.join(" · ") || t.noChanges : "–"],
                hint: { text: t.nextChange, key: "Alt ↓" },
            }}
        >
            {mode === "inline" && hasBoth ? (
                <Sheet tag={t.inline} focus className="h-[60dvh] lg:h-auto lg:min-h-0 lg:flex-1" meta={parts.join(" · ") || t.noChanges}>
                    <InlineView rows={rows} before={shownBefore} after={shownAfter} />
                </Sheet>
            ) : (
                <div className="relative grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
                    {(["before", "after"] as const).map((side) => {
                        const isBefore = side === "before";
                        const text = isBefore ? before : after;
                        const view = isBefore ? left : right;
                        return (
                            <Sheet
                                key={side}
                                tag={t[side]}
                                focus={!isBefore && hasBoth}
                                meta={lineText(text)}
                                className="h-[34dvh] lg:h-auto"
                                actions={
                                    <InputActions
                                        onText={(value) => setText("diff", value, side)}
                                        onClear={text ? () => setText("diff", "", side) : undefined}
                                    />
                                }
                            >
                                <CodeEditor
                                    label={t[side]}
                                    value={text}
                                    onChange={isBefore ? setBefore : setAfter}
                                    placeholder={code.pasteHint}
                                    marks={isFresh ? view.marks : undefined}
                                    lineTones={view.tones}
                                    lineSigns={view.signs}
                                    reveal={isBefore ? leftReveal : rightReveal}
                                />
                            </Sheet>
                        );
                    })}
                    {total > 0 && (
                        <div aria-hidden className="absolute top-10 bottom-0 left-1/2 hidden w-1 -translate-x-1/2 bg-line lg:block">
                            {rows.length < 2000 &&
                                rows.map((row, i) =>
                                    row.kind === "same" ? null : (
                                        <i
                                            key={i}
                                            className={cn("absolute -left-0.5 min-h-0.5 w-2 rounded-xs", row.kind === "added" ? "bg-ok" : row.kind === "removed" ? "bg-err" : "bg-acc")}
                                            style={{ top: `${(i / rows.length) * 100}%`, height: `max(2px, calc(${100 / rows.length}% - 1px))`, maxHeight: 16 }}
                                        />
                                    ),
                                )}
                        </div>
                    )}
                </div>
            )}
        </ToolFrame>
    );
}
