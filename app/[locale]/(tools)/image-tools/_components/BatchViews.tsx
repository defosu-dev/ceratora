"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { Core } from "@/components/decor/core";
import { Choice, HudButton, IconButton, KeyValue, Label, Note, stagger, Tag, Toggle } from "@/components/hud";
import { CountBytes } from "@/components/hud/count";
import { downloadBlob, formatBytes, formatChange, getChange } from "@/lib/files";
import { format, plural } from "@/lib/i18n";
import { imageMessages } from "@/lib/i18n/image";
import { shellMessages } from "@/lib/i18n/shell";
import {
    backToEditing,
    type BatchRun,
    getRunProgress,
    type Result,
    setActive,
    setSettings,
    useImageStore,
} from "@/lib/image/store";
import { cn } from "@/lib/utils";
import { ArrowLeft, ArrowRight, Check, Columns2, Cpu, Download, FileArchive, Files, Folder } from "lucide-react";
import { useEffect, useRef } from "react";
import { getFormatName } from "./Stage";

const sum = (results: Result[], pick: (result: Result) => number) =>
    results.reduce((total, result) => total + pick(result), 0);

export const getResultTotals = (results: Result[]) => {
    const before = sum(results, (result) => result.originalSize);
    const after = sum(results, (result) => result.blob.size);
    return { before, after, change: getChange(before, after) };
};

/** The right panel while a batch runs. */
export function ProcessingPanel({ run }: { run: BatchRun }) {
    const { locale } = useAppProvider();
    const t = useText(imageMessages);
    const logRef = useRef<HTMLOListElement>(null);
    useEffect(() => {
        logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
    }, [run.log.length]);

    const nodes = [t.stRead, t.stResize, t.stCompress, t.stPack];
    const progress = getRunProgress(run);
    const step = progress === 1 ? 3 : { read: 0, background: 0, resize: 1, compress: 2, pack: 3 }[run.stage];
    return (
        <div className="space-y-5">
            <div className="flex h-7 items-center gap-4">
                <h2 className="label font-semibold">{t.batch}</h2>
                <Tag tone="acc" dot className="ml-auto">{t.running}</Tag>
            </div>
            <ol className="grid grid-cols-4">
                {nodes.map((node, i) => (
                    <li key={node} className="relative flex flex-col items-center gap-2 text-center">
                        {i > 0 && (
                            <i className={cn("absolute top-[2.0625rem] right-[calc(50%+0.6rem)] left-[calc(-50%+0.6rem)] h-0.5 transition-colors duration-300", i <= step ? "bg-acc" : "bg-line-2")} />
                        )}
                        <span className={cn("label text-[0.625rem]", i <= step ? "text-acc-tx" : "text-tx-3")}>0{i + 1}</span>
                        <span
                            className={cn(
                                "flex size-4.5 items-center justify-center rounded-full border-2 transition-colors duration-300",
                                i < step ? "border-acc bg-acc" : i === step ? "border-acc" : "border-line-3",
                            )}
                        >
                            {i === step && <i className="size-2 animate-node rounded-full bg-acc" />}
                        </span>
                        <span className={cn("label text-[0.625rem]", i <= step ? "text-tx" : "text-tx-3")}>{node}</span>
                    </li>
                ))}
            </ol>
            <div className="hidden lg:block">
                <Label>{t.log}</Label>
                <ol
                    ref={logRef}
                    role="log"
                    className="h-32 space-y-1.5 overflow-y-auto rounded-sm border border-line-2 bg-card p-2.5 font-mono text-[0.6875rem]"
                >
                    {run.log.map((line, i) => (
                        <li key={i} className="flex gap-3">
                            <span className="shrink-0 text-tx-3">[{line.time}]</span>
                            <span className={cn("min-w-0 break-words", line.kind === "failed" && "text-err")}>
                                {line.kind === "start"
                                    ? format(t.logStart, { files: plural(locale, line.count!, t.fileCount), size: formatBytes(line.bytes!) })
                                    : line.kind === "failed"
                                      ? `${line.name} → ${t.logFailed}`
                                      : `${line.name} → ${line.kept ? t.keptMark : `${line.quality}%`} · ${formatBytes(line.bytes!)}`}
                            </span>
                        </li>
                    ))}
                    <li><i className="inline-block h-3 w-1.5 animate-caret bg-acc" /></li>
                </ol>
            </div>
            <KeyValue
                items={[
                    { label: t.doneCount, value: format(t.ofCount, { i: run.done.length, n: run.ids.length }) },
                    { label: t.savedSoFar, value: formatBytes(Math.max(0, run.saved)), tone: "ok" },
                ]}
            />
            <div className="hidden lg:block">
                <Note>{t.locked}</Note>
            </div>
            <Core progress={progress} className="mx-auto hidden h-40 lg:flex [@media(max-height:52rem)]:lg:hidden">
                <Cpu className="size-9 text-acc-tx" strokeWidth={1.5} />
            </Core>
        </div>
    );
}

/** The right panel with a finished batch. */
export function ResultsPanel() {
    const { locale } = useAppProvider();
    const t = useText(imageMessages);
    const shell = useText(shellMessages);
    const results = useImageStore((state) => state.results);
    const settings = useImageStore((state) => state.settings);
    const elapsed = useImageStore((state) => state.elapsed);
    const { before, after } = getResultTotals(results);
    const saved = before - after;
    return (
        <div className="space-y-5">
            <div className="hidden h-7 items-center gap-4 lg:flex">
                <h2 className="label font-semibold">{t.results}</h2>
                <Tag tone="ok" className="ml-auto">{t.done}</Tag>
            </div>
            {saved > 0 && (
                <div className="hidden lg:block">
                    <p className="label text-tx-3">{t.saved}</p>
                    <p className="mt-1 font-mono text-3xl font-medium text-ok"><CountBytes value={saved} /></p>
                </div>
            )}
            <div className="hidden lg:block">
                <KeyValue
                    items={[
                        { label: t.before, value: formatBytes(before) },
                        { label: t.after, value: formatBytes(after) },
                        // Files that were ready before the click take no time.
                        ...(elapsed < 0.1
                            ? []
                            : [{ label: t.time, value: format(t.seconds, { s: elapsed.toFixed(1) }) }]),
                    ]}
                />
            </div>
            {results.length > 1 && (
                <div>
                    <Label>{t.downloadAs}</Label>
                    <Choice
                        label={t.downloadAs}
                        columns={2}
                        value={settings.downloadAs}
                        onChange={(downloadAs) => setSettings({ downloadAs })}
                        options={[
                            { value: "zip", label: ".zip", icon: FileArchive, hint: format(t.oneFile, { size: formatBytes(after) }) },
                            { value: "files", label: t.asFiles, icon: Files, hint: plural(locale, results.length, t.fileCount) },
                        ]}
                    />
                </div>
            )}
            {settings.downloadAs === "zip" && results.length > 1 && results.some((result) => result.folder) && (
                <Toggle
                    icon={Folder}
                    label={t.keepFolders}
                    checked={settings.keepFolders}
                    onChange={(keepFolders) => setSettings({ keepFolders })}
                    onLabel={shell.on}
                    offLabel={shell.off}
                />
            )}
            <HudButton kind="dashed" icon={ArrowLeft} className="w-full" onClick={backToEditing}>
                {t.backToEditing}
            </HudButton>
        </div>
    );
}

/** The table of finished files in the work area. */
export function ResultsView({ onCompare }: { onCompare: (id: string) => void }) {
    const { locale } = useAppProvider();
    const t = useText(imageMessages);
    const results = useImageStore((state) => state.results);
    const entries = useImageStore((state) => state.entries);
    const failed = useImageStore((state) => state.failed);
    const elapsed = useImageStore((state) => state.elapsed);
    const activeId = useImageStore((state) => state.activeId);
    const { before, after, change } = getResultTotals(results);
    const files = plural(locale, results.length, t.fileCount);
    const failedNames = entries.filter((entry) => failed.includes(entry.id)).map((entry) => entry.file.name);
    const columns = "lg:grid-cols-[2rem_4.5rem_minmax(8rem,1.6fr)_6.5rem_minmax(10.5rem,1fr)_4rem_5rem]";
    return (
        <div className="stage min-h-0 flex-1 overflow-y-auto px-4 py-5 lg:px-10 lg:py-7">
            <p className="label text-ok">{elapsed < 0.1 ? t.done : format(t.complete, { s: elapsed.toFixed(1) })}</p>
            <div className="relative mt-1 mb-6 flex flex-wrap items-center gap-x-14 gap-y-2 lg:mb-9">
                <Core progress={1} className="absolute! top-1/2 right-2 hidden h-28 -translate-y-1/2 text-ok! xl:flex">
                    <Check className="size-8 text-ok" strokeWidth={2.5} />
                </Core>
                <p className={cn("animate-rise text-6xl font-semibold tracking-tighter lg:text-7xl", change <= 0 ? "text-ok" : "text-tx")}>
                    {formatChange(change)}
                </p>
                <div>
                    <p className="flex items-center gap-2.5 font-mono text-lg font-medium lg:text-2xl">
                        {formatBytes(before)} <ArrowRight className="size-5 text-tx-3" /> {formatBytes(after)}
                    </p>
                    <p className="mt-1 text-sm text-tx-2">
                        {after <= before
                            ? format(t.savedAcross, { size: formatBytes(before - after), files })
                            : format(t.grewAcross, { size: formatBytes(after - before) })}
                    </p>
                </div>
            </div>
            {failedNames.length > 0 && (
                <Note tone="err" className="mb-4">{format(t.failedFiles, { names: failedNames.join(", ") })}</Note>
            )}
            <div className={cn("label mb-2 hidden items-center gap-3 border border-line-2 bg-card px-3.5 py-2 text-[0.625rem] text-tx-3 lg:grid", columns)}>
                <span>#</span>
                <span className="col-span-2">{t.colFile}</span>
                <span>{t.colSize}</span>
                <span>{t.colChange}</span>
                <span>{t.colSaved}</span>
            </div>
            <ul className="space-y-2">
                {results.map((result, i) => {
                    const entry = entries.find((item) => item.id === result.id);
                    const rowChange = getChange(result.originalSize, result.blob.size);
                    return (
                        <li
                            key={result.id}
                            style={stagger(i)}
                            className={cn(
                                "relative grid animate-rise grid-cols-[3.5rem_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-md border bg-card p-2.5 transition-colors lg:px-3.5",
                                columns,
                                result.id === activeId ? "border-acc bg-[color-mix(in_oklab,var(--acc)_7%,var(--card))]" : "border-line-2 hover:border-line-3",
                            )}
                        >
                            <button
                                type="button"
                                aria-label={`${t.compareWith}: ${result.name}`}
                                onClick={() => {
                                    setActive(result.id);
                                    onCompare(result.id);
                                }}
                                className="absolute inset-0 rounded-md"
                            />
                            <span className={cn("label hidden text-[0.625rem] lg:block", result.id === activeId ? "text-acc-tx" : "text-tx-3")}>
                                {String(i + 1).padStart(2, "0")}
                            </span>
                            <span className="checker h-10 w-14 overflow-hidden rounded-sm lg:h-11 lg:w-16">
                                {entry?.thumbUrl && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={entry.thumbUrl} alt="" className="size-full object-cover" />
                                )}
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate font-mono text-[0.8125rem] font-medium">{result.name}</span>
                                <span className="label hidden text-[0.625rem] text-tx-3 lg:block">
                                    {entry && format(t.from, { format: getFormatName(entry.file) })}
                                    {result.folder && ` · ${result.folder}`}
                                </span>
                                <span className="font-mono text-[0.6875rem] text-tx-3 lg:hidden">
                                    {formatBytes(result.originalSize)} → {formatBytes(result.blob.size)}
                                </span>
                            </span>
                            <span className="hidden font-mono text-[0.6875rem] text-tx-2 lg:block">{result.width}×{result.height}</span>
                            <span className="hidden items-center gap-2 font-mono text-xs whitespace-nowrap lg:flex">
                                <s className="text-tx-3">{formatBytes(result.originalSize)}</s>
                                <ArrowRight className="size-3 text-tx-3" />
                                <b className="font-medium">{formatBytes(result.blob.size)}</b>
                            </span>
                            <span className={cn("font-mono text-[0.6875rem]", rowChange < 0 ? "text-ok" : "text-tx-2")}>{formatChange(rowChange)}</span>
                            <span className="relative flex justify-end gap-2">
                                <IconButton
                                    icon={Columns2}
                                    label={t.compareWith}
                                    className="hidden lg:inline-flex"
                                    onClick={() => {
                                        setActive(result.id);
                                        onCompare(result.id);
                                    }}
                                />
                                <IconButton
                                    icon={Download}
                                    label={`${t.download}: ${result.name}`}
                                    onClick={() => downloadBlob(result.blob, result.name)}
                                />
                            </span>
                        </li>
                    );
                })}
            </ul>
            <p className="mt-4 flex items-center gap-2 text-xs text-tx-3">
                <Check className="size-3.5" />
                {t.rowHint}
            </p>
            <div className="mt-6 lg:hidden">
                <ResultsPanel />
            </div>
        </div>
    );
}
