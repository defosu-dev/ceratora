"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { Choice, Label } from "@/components/hud";
import { getPosition, type Position } from "@/lib/code/text";
import { format } from "@/lib/i18n";
import { codeMessages } from "@/lib/i18n/code";
import { cn } from "@/lib/utils";
import { ClipboardPaste, FolderOpen, Pause, X } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { toast } from "react-toastify";
import { SheetButton } from "./Sheet";

/** Paste, open and clear for the head of an input sheet. */
export function InputActions({
    onText,
    onFile,
    accept,
    onClear,
}: {
    onText?: (text: string, fileName?: string) => void;
    onFile?: (file: File) => void;
    accept?: string;
    onClear?: () => void;
}) {
    const t = useText(codeMessages);
    const input = useRef<HTMLInputElement>(null);
    return (
        <>
            {onText && (
                <SheetButton
                    icon={ClipboardPaste}
                    label={t.pasteText}
                    onClick={() => {
                        navigator.clipboard.readText().then(
                            (text) => text && onText(text.replace(/\r\n?/g, "\n")),
                            () => toast.info(t.clipboardBlocked),
                        );
                    }}
                />
            )}
            <SheetButton icon={FolderOpen} label={t.openFile} onClick={() => input.current?.click()} />
            <input
                ref={input}
                type="file"
                accept={accept}
                aria-label={t.openFile}
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    if (onFile) onFile(file);
                    else void file.text().then((text) => onText?.(text, file.name));
                }}
            />
            {onClear && <SheetButton icon={X} label={t.clear} onClick={onClear} />}
        </>
    );
}

export type Indent = "2" | "4" | "tab";
export const getIndent = (indent: Indent) =>
    indent === "tab" ? "\t" : " ".repeat(Number(indent));
export const getTabOptions = (indent: Indent) => ({
    tabWidth: indent === "tab" ? 4 : Number(indent),
    useTabs: indent === "tab",
});

export function useIndentName(indent: Indent) {
    const t = useText(codeMessages);
    return { "2": t.spaces2, "4": t.spaces4, tab: t.tab }[indent];
}

export function IndentChoice({
    value,
    onChange,
    withTab = true,
}: {
    value: Indent;
    onChange: (indent: Indent) => void;
    withTab?: boolean;
}) {
    const t = useText(codeMessages);
    return (
        <div>
            <Label>{t.indent}</Label>
            <Choice<Indent>
                label={t.indent}
                columns={withTab ? 3 : 2}
                value={value}
                onChange={onChange}
                options={[
                    { value: "2", label: t.spaces2 },
                    { value: "4", label: t.spaces4 },
                    ...(withTab ? [{ value: "tab" as const, label: t.tab }] : []),
                ]}
                className="[&_button]:text-xs"
            />
        </div>
    );
}

/** Shown in the output while there is nothing to show. */
export function Placeholder({ title, hint, paused }: { title: string; hint?: string; paused?: boolean }) {
    return (
        <div className="flex size-full flex-col items-center justify-center px-6 text-center">
            {paused && <Pause className="mb-3 size-5 text-tx-3" />}
            <p className={cn("text-[0.8125rem]", paused ? "font-medium text-tx-2" : "text-tx-3")}>{title}</p>
            {hint && <p className="mt-1 text-xs text-tx-3">{hint}</p>}
        </div>
    );
}

export interface ProblemItem extends Position {
    text: string;
}

export const locate = (text: string, offset: number, message: string): ProblemItem => ({
    ...getPosition(text, offset),
    text: message,
});

const PROBLEMS_SHOWN = 4;

/** Cards under the sheets; each jumps to its line. */
export function ProblemCards({
    problems,
    onOpen,
    tone = "err",
}: {
    problems: ProblemItem[];
    onOpen: (problem: ProblemItem, index: number) => void;
    tone?: "err" | "acc";
}) {
    const t = useText(codeMessages);
    const hidden = problems.length - PROBLEMS_SHOWN;
    return (
        <ul className="mt-3 grid gap-2 lg:mt-4 lg:grid-cols-2">
            {problems.slice(0, PROBLEMS_SHOWN).map((problem, i) => (
                <li key={i}>
                    <button
                        type="button"
                        onClick={() => onOpen(problem, i)}
                        className={cn(
                            "block w-full rounded-sm border px-3 py-1.5 text-left",
                            tone === "err" ? "border-err/40 bg-err/7 hover:border-err" : "border-acc/40 bg-acc/7 hover:border-acc",
                        )}
                    >
                        <span className={cn("label block text-[0.5625rem]", tone === "err" ? "text-err" : "text-acc-tx")}>
                            {format(t.lineNumber, { line: problem.line })}
                            {i === PROBLEMS_SHOWN - 1 && hidden > 0 && ` · ${format(t.more, { n: hidden })}`}
                        </span>
                        <span className="block truncate text-xs">{problem.text}</span>
                    </button>
                </li>
            ))}
        </ul>
    );
}

/** A small window about one problem, with an optional fix. */
export function ProblemPopover({
    problem,
    onClose,
    children,
}: {
    problem: ProblemItem;
    onClose: () => void;
    children?: ReactNode;
}) {
    const t = useText(codeMessages);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);
    return (
        <div role="status" className="animate-fade rounded-md border border-err/50 bg-raise p-3 shadow-float">
            <button type="button" aria-label={t.escCloses} onClick={onClose} className="absolute top-1 right-1 flex size-7 items-center justify-center text-tx-3 hover:text-tx">
                <X className="size-3.5" />
            </button>
            <p className="label text-[0.625rem] text-err">
                {format(t.position, { line: problem.line, column: problem.column })}
            </p>
            <p className="mt-0.5 text-[0.8125rem] font-medium">{problem.text}</p>
            <div className="mt-2 flex items-center gap-3">
                {children}
                <span className="hidden text-[0.6875rem] text-tx-3 lg:inline">{t.escCloses}</span>
            </div>
        </div>
    );
}

/** Runs `action` on Ctrl or Cmd with Shift and a key. */
export function useShortcut(code: string, action: () => void) {
    const latest = useRef(action);
    useEffect(() => {
        latest.current = action;
    });
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!(e.ctrlKey || e.metaKey) || !e.shiftKey || e.code !== code) return;
            e.preventDefault();
            latest.current();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [code]);
}

/** A row of a result list: name, value, copy on click. */
export function ResultRow({
    name,
    value,
    onCopy,
    copyLabel,
    active,
    tone,
    children,
}: {
    name: ReactNode;
    value: string;
    onCopy: () => void;
    copyLabel: string;
    active?: boolean;
    tone?: "ok";
    children?: ReactNode;
}) {
    return (
        <li>
            <button
                type="button"
                title={copyLabel}
                onClick={onCopy}
                className={cn(
                    "group grid w-full gap-x-4 gap-y-0.5 border-b border-line px-3.5 py-2.5 text-left transition-colors hover:bg-raise lg:grid-cols-[9.5rem_minmax(0,1fr)_auto]",
                    active && "bg-acc/8",
                )}
            >
                <span className={cn("label self-center text-[0.625rem]", active ? "text-acc-tx" : "text-tx-3")}>{name}</span>
                <span className={cn("font-mono text-[0.8125rem] break-all whitespace-pre-wrap", tone === "ok" && "text-ok")}>{value || "–"}</span>
                <span className="label hidden self-center text-[0.5625rem] text-tx-3 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 lg:block">
                    {children ?? copyLabel}
                </span>
            </button>
        </li>
    );
}
