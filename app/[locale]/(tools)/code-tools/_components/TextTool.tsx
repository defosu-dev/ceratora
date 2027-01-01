"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { Field, HudButton, Label, type Tone } from "@/components/hud";
import type { Language, Mark } from "@/lib/code/highlight";
import { openText, setText, useFileName, useToolText } from "@/lib/code/store";
import { countLines, getByteLength } from "@/lib/code/text";
import type { ToolId } from "@/lib/code/tools";
import { downloadText, formatBytes, formatChange, getChange } from "@/lib/files";
import { format, plural } from "@/lib/i18n";
import { codeMessages } from "@/lib/i18n/code";
import { Copy, Download, WandSparkles } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { CodeEditor, type LineTone, MARKS } from "./CodeEditor";
import {
    InputActions,
    Placeholder,
    ProblemCards,
    type ProblemItem,
    ProblemPopover,
    useShortcut,
} from "./parts";
import { Sheet, SheetButton, SplitPanes } from "./Sheet";
import { type FrameSection, type Mode, ToolFrame } from "./ToolFrame";

export interface TextProblem extends ProblemItem {
    start: number;
    end: number;
    onFix?: () => void;
}

interface TextToolProps<M extends string> {
    tool: ToolId;
    modes: Mode<M>[];
    mode: M;
    onMode: (mode: M) => void;
    sections: FrameSection[];
    inputLanguage?: Language;
    inputPlaceholder?: string;
    accept?: string;
    onFile?: (file: File) => void;
    /** Changes a text right after it was pasted. */
    fixPasted?: (text: string) => string;
    /** Shows this in place of the input field, such as a picked file. */
    inputView?: { meta: string; bytes: number; node: ReactNode; onClear: () => void };
    lineTones?: Map<number, LineTone>;
    /** Colours explained under the input. */
    legend?: ReactNode;

    output: string;
    outputLanguage?: Language;
    outputView?: ReactNode;
    /** The size of what `outputView` shows. */
    outputBytes?: number;
    /** What the output is called, such as "formatted". */
    title: string;
    pending?: boolean;
    problems?: TextProblem[];
    /** Problems that don't stop the output, such as skipped rules. */
    warnings?: ProblemItem[];
    fixable?: number;
    onFixAll?: () => void;
    chip?: string;
    /** Name with an extension. */
    downloadName: string;
    /** For what the main button does; copying is the default. */
    primary?: "copy" | "download";
    downloadLabel?: string;
    onDownload?: () => void;
    /** Shows the change in size instead of "Valid". */
    showChange?: boolean;
    summaryHint?: string;
    readoutHint?: { text: string; key?: string };
    /** Ctrl Shift F puts the output into the input. */
    canFormatInput?: boolean;
    children?: ReactNode;
}

/** The layout of tools that turn one text into another. */
export function TextTool<M extends string>(props: TextToolProps<M>) {
    const { tool, output, title, pending = false, problems = [], warnings = [], inputView } = props;
    const { locale } = useAppProvider();
    const t = useText(codeMessages);
    const copy = useCopy();
    const [text, changeText] = useToolText(tool);
    const fileName = useFileName(tool);
    /** Which problem the small window shows; null once it was closed. */
    const [opened, setOpened] = useState<number | null>(0);
    const [reveal, setReveal] = useState<{ line: number; key: number } | null>(null);

    const hasInput = inputView !== undefined || text.trim() !== "";
    const hasProblems = problems.length > 0;
    const hasOutput = !hasProblems && (output !== "" || props.outputView !== undefined);
    const current = opened === null ? undefined : problems[opened];
    const marks = useMemo<Mark[]>(
        () =>
            problems.map(({ start, end }) => ({
                start,
                end: Math.max(end, start + 1),
                className: MARKS.error,
            })),
        [problems],
    );
    const lineTones = useMemo(
        () =>
            hasProblems
                ? new Map<number, LineTone>(problems.map(({ line }) => [line, "err"]))
                : props.lineTones,
        [hasProblems, problems, props.lineTones],
    );

    const receive = (value: string, name?: string) => {
        setOpened(0);
        inputView?.onClear();
        openText(tool, { input: props.fixPasted ? props.fixPasted(value) : value }, name);
    };
    useShortcut("KeyF", () => {
        if (props.canFormatInput && hasOutput) changeText(output);
    });

    const inBytes = inputView?.bytes ?? getByteLength(text);
    const outBytes = props.outputBytes ?? getByteLength(output);
    const change = getChange(inBytes, outBytes);
    const inLines = plural(locale, countLines(text), t.lineCount);
    const outLines = plural(locale, countLines(output), t.lineCount);
    const tag: { tone: Tone; text: string } | undefined =
        !hasOutput || output === ""
            ? undefined
            : props.showChange
              ? { tone: change < 0 ? "ok" : "mute", text: formatChange(change) }
              : { tone: "ok", text: t.valid };
    const outText = !hasOutput ? "–" : output === "" ? formatBytes(outBytes, locale) : `${formatBytes(outBytes, locale)} · ${outLines}`;
    const problemCount = plural(locale, problems.length, t.problemCount);
    const download = props.onDownload ?? (() => downloadText(output, props.downloadName));

    const copyButton = (kind: "primary" | "dashed") => (
        <HudButton kind={kind} size="lg" icon={Copy} disabled={!hasOutput || output === ""} onClick={() => copy(output)}>
            {props.primary === "download" ? t.copy : t.copyOutput}
        </HudButton>
    );

    return (
        <ToolFrame
            tool={tool}
            mode={props.mode}
            onMode={props.onMode}
            modes={props.modes}
            sections={props.sections}
            onText={receive}
            onFile={props.onFile}
            recent={{ title, info: hasOutput && !pending && !inputView ? formatBytes(outBytes, locale) : null }}
            summary={
                hasProblems
                    ? {
                          label: t.problems,
                          value: String(problems.length),
                          tone: "err",
                          hint: t.pausedTitle,
                          meter: { value: 0, tone: "err" },
                      }
                    : {
                          label: t.youGet,
                          value: hasOutput ? formatBytes(outBytes, locale) : pending && hasInput ? t.working : "–",
                          hint: hasOutput
                              ? (props.summaryHint ?? `${outLines} · ${format(t.fromSize, { size: formatBytes(inBytes, locale) })}`)
                              : t.waiting,
                          tag,
                          meter: { value: hasOutput ? (props.showChange ? outBytes / (inBytes || 1) : 1) : 0, tone: "ok" },
                      }
            }
            buttons={
                hasProblems && props.onFixAll ? (
                    <HudButton kind="primary" size="lg" icon={WandSparkles} disabled={!props.fixable} onClick={props.onFixAll}>
                        {format(t.fixAll, { n: props.fixable ?? 0 })}
                    </HudButton>
                ) : props.primary === "download" ? (
                    <>
                        {copyButton("dashed")}
                        <HudButton kind="primary" size="lg" icon={Download} disabled={!hasOutput} onClick={download}>
                            {props.downloadLabel ?? t.download}
                        </HudButton>
                    </>
                ) : (
                    copyButton("primary")
                )
            }
            readout={
                hasProblems
                    ? undefined
                    : {
                          before: [t.input, hasInput ? `${formatBytes(inBytes, locale)}${inputView ? "" : ` · ${inLines}`}` : "–"],
                          after: [t.output, outText],
                          tag,
                          hint: props.readoutHint ?? (props.canFormatInput ? { text: t.formatsInput, key: "Ctrl ⇧ F" } : undefined),
                      }
            }
        >
            <SplitPanes
                showSecond={hasOutput}
                tabs={[
                    `${t.input} · ${hasProblems ? problemCount : text ? inLines : (inputView?.meta ?? t.empty)}`,
                    `${t.output} · ${hasOutput ? (output ? outLines : title) : hasProblems ? t.paused : t.empty}`,
                ]}
                chip={hasOutput ? props.chip : undefined}
                first={
                    <Sheet
                        tag={t.input}
                        error={hasProblems}
                        meta={
                            inputView?.meta ??
                            (text === "" ? t.empty : hasProblems ? `${inLines} · ${problemCount}` : [fileName, inLines].filter(Boolean).join(" · "))
                        }
                        actions={
                            <InputActions
                                accept={props.accept}
                                onText={receive}
                                onFile={props.onFile}
                                onClear={
                                    text || inputView
                                        ? () => {
                                              inputView?.onClear();
                                              setText(tool, "");
                                          }
                                        : undefined
                                }
                            />
                        }
                    >
                        {inputView?.node ?? (
                            <CodeEditor
                                label={t.input}
                                value={text}
                                onChange={(value) => {
                                    changeText(value);
                                    // Typing shouldn't open windows over the text.
                                    setOpened(null);
                                }}
                                onPasted={(value) => {
                                    setTimeout(() => setOpened(0));
                                    return props.fixPasted ? props.fixPasted(value) : value;
                                }}
                                language={props.inputLanguage}
                                placeholder={props.inputPlaceholder ?? t.pasteHint}
                                marks={marks}
                                lineTones={lineTones}
                                reveal={reveal}
                                popover={
                                    current && {
                                        line: current.line,
                                        content: (
                                            <ProblemPopover problem={current} onClose={() => setOpened(null)}>
                                                {current.onFix && (
                                                    <HudButton size="sm" className="h-7" onClick={current.onFix}>
                                                        {t.fix}
                                                    </HudButton>
                                                )}
                                            </ProblemPopover>
                                        ),
                                    }
                                }
                            />
                        )}
                        {props.legend && !hasProblems && (
                            <div className="label pointer-events-none absolute inset-x-0 bottom-0 flex gap-4 bg-panel px-3.5 py-2 text-[0.5625rem] text-tx-3">
                                {props.legend}
                            </div>
                        )}
                    </Sheet>
                }
                second={
                    <Sheet
                        tag={t.output}
                        focus={hasOutput}
                        meta={hasOutput ? (output ? `${title} · ${outLines}` : title) : hasProblems ? t.paused : t.empty}
                        actions={
                            <>
                                <SheetButton icon={Copy} label={t.copy} disabled={!hasOutput || !output} onClick={() => copy(output)} />
                                <SheetButton icon={Download} label={t.download} disabled={!hasOutput} onClick={download} />
                            </>
                        }
                    >
                        {hasOutput ? (
                            (props.outputView ?? (
                                <CodeEditor
                                    label={t.output}
                                    value={output}
                                    language={props.outputLanguage}
                                    numbers={output.includes("\n")}
                                />
                            ))
                        ) : (
                            <Placeholder
                                paused={hasProblems}
                                title={hasProblems ? t.pausedTitle : pending && hasInput ? t.working : t.waiting}
                                hint={hasProblems ? t.pausedHint : undefined}
                            />
                        )}
                    </Sheet>
                }
            />
            {(hasProblems || warnings.length > 0) && (
                <ProblemCards
                    problems={hasProblems ? problems : warnings}
                    tone={hasProblems ? "err" : "acc"}
                    onOpen={(problem, i) => {
                        if (hasProblems) setOpened(i);
                        setReveal({ line: problem.line, key: Date.now() });
                    }}
                />
            )}
            {props.children}
        </ToolFrame>
    );
}

/** The section with the name of the downloaded file. */
export function useExportSection(
    extension: string,
    name: string,
    onChange: (name: string) => void,
): FrameSection {
    const t = useText(codeMessages);
    return {
        id: "export",
        title: t.export,
        value: `${name || "file"}${extension}`,
        body: (
            <div>
                <Label>{t.fileName}</Label>
                <Field label={t.fileName} suffix={extension} value={name} onChange={(e) => onChange(e.target.value)} />
            </div>
        ),
    };
}
