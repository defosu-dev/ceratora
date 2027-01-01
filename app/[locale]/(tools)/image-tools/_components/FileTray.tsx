"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { Brackets, Meter, stagger, Tag } from "@/components/hud";
import { formatBytes, formatChange, getChange } from "@/lib/files";
import { format, plural } from "@/lib/i18n";
import { imageMessages } from "@/lib/i18n/image";
import {
    type Entry,
    getCurrentEstimate,
    hasFailed,
    isIncluded,
    removeEntries,
    renameEntry,
    selectAll,
    setActive,
    toggleSelected,
    useActiveEntry,
    useImageStore,
    useOutputNames,
} from "@/lib/image/store";
import { withTransition } from "@/lib/motion";
import { getAlt } from "@/lib/site";
import { cn } from "@/lib/utils";
import { ArrowRight, Check, Loader2, PenLine, Plus, Trash2, X } from "lucide-react";
import { useEffect, useRef } from "react";
import { getTotals } from "./totals";
import { reviewResult, uiStore, useUi } from "./uiState";

function RenameInput({ entry, base }: { entry: Entry; base: string }) {
    const t = useText(imageMessages);
    const ref = useRef<HTMLInputElement>(null);
    const cancelled = useRef(false);
    /** The name to go back to on Escape. */
    const previous = useRef(entry.customName);
    useEffect(() => ref.current?.select(), []);
    const close = () => uiStore.set({ renamingId: null });
    return (
        <input
            ref={ref}
            autoFocus
            aria-label={t.rename}
            defaultValue={base}
            spellCheck={false}
            onChange={(e) => renameEntry(entry.id, e.target.value)}
            onBlur={() => !cancelled.current && close()}
            onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") close();
                if (e.key === "Escape") {
                    cancelled.current = true;
                    renameEntry(entry.id, previous.current ?? "");
                    close();
                }
            }}
            className="w-full min-w-0 rounded-sm border border-acc bg-acc/10 px-1 font-mono text-xs outline-none"
        />
    );
}

function FileCard({ entry, index }: { entry: Entry; index: number }) {
    const { locale } = useAppProvider();
    const t = useText(imageMessages);
    const settings = useImageStore((state) => state.settings);
    const estimates = useImageStore((state) => state.estimates);
    const phase = useImageStore((state) => state.phase);
    const run = useImageStore((state) => state.run);
    const result = useImageStore((state) =>
        state.results.find((item) => item.id === entry.id),
    );
    const active = useActiveEntry();
    const name = useOutputNames().get(entry.id);
    const isRenaming = useUi((state) => state.renamingId === entry.id);

    const running = phase === "processing";
    const inRun = run?.ids.includes(entry.id) ?? false;
    const isDone = run?.done.includes(entry.id) || result !== undefined;
    const isCurrent = running ? run?.current === entry.id : active?.id === entry.id;
    const image = result ?? getCurrentEstimate(entry, settings, estimates);
    const dimmed = phase === "edit" ? !isIncluded(entry) : !isDone && !isCurrent;
    const { edits } = entry;
    const marks = [
        edits.background.removed && t.cutMark,
        edits.crop && t.cropMark,
        edits.strokes.length > 0 && plural(locale, edits.strokes.length, t.drawMark),
    ].filter(Boolean);
    const change = image ? getChange(entry.file.size, image.blob.size) : 0;
    const shownName =
        result?.name ??
        (entry.customName || settings.name || settings.prefix || settings.suffix || settings.tidy
            ? name?.full
            : entry.file.name) ??
        entry.file.name;

    const startRename = () => {
        setActive(entry.id);
        uiStore.set({ renamingId: entry.id });
    };

    return (
        <li className="relative shrink-0 animate-push" style={{ ...stagger(index), viewTransitionName: `file-${entry.id}` }}>
            <div
                className={cn(
                    "group relative flex w-42 flex-col rounded-md border bg-card p-2 transition-colors lg:w-53.5 lg:p-2.5",
                    isCurrent ? "border-acc" : "border-line-2 hover:border-line-3",
                )}
            >
                {isCurrent && <Brackets size={9} offset={6} />}
                <button
                    type="button"
                    aria-label={entry.file.name}
                    aria-current={isCurrent}
                    disabled={running || (phase === "results" && !result)}
                    onClick={() => (result ? reviewResult(entry.id) : setActive(entry.id))}
                    onDoubleClick={() => phase === "edit" && startRename()}
                    className="absolute inset-0 rounded-md"
                />
                <div className="pointer-events-none flex gap-3">
                    <span
                        className={cn(
                            "checker relative h-11 w-14 shrink-0 overflow-hidden rounded-sm lg:h-13.5 lg:w-18",
                            dimmed && "opacity-50",
                        )}
                    >
                        {entry.thumbUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={entry.thumbUrl} alt={getAlt(entry.file.name)} className="size-full animate-fade object-cover" />
                        ) : (
                            !entry.unreadable && (
                                <Loader2 className="absolute inset-0 m-auto size-4 animate-spin text-tx-3" />
                            )
                        )}
                        {running && isCurrent && !isDone && (
                            <Loader2 className="absolute inset-0 m-auto size-6 animate-spin text-acc" />
                        )}
                        {phase !== "edit" && isDone && (
                            <span className="absolute top-1 left-1 flex size-4.5 items-center justify-center rounded-full animate-pop bg-ok text-black">
                                <Check className="size-3" strokeWidth={3} />
                            </span>
                        )}
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className={cn("label text-[0.625rem]", isCurrent ? "text-acc-tx" : "text-tx-3")}>
                            {String(index + 1).padStart(2, "0")}
                        </p>
                        {isRenaming ? (
                            <div className="pointer-events-auto relative">
                                <RenameInput entry={entry} base={name?.base ?? ""} />
                            </div>
                        ) : (
                            <p title={shownName} className="truncate font-mono text-xs font-medium">
                                {shownName}
                            </p>
                        )}
                        <p
                            className={cn(
                                "label truncate text-[0.625rem]",
                                marks.length > 0 || isRenaming ? "text-acc-tx" : entry.unreadable ? "text-err" : "text-tx-3",
                            )}
                        >
                            {isRenaming
                                ? t.renameHint
                                : entry.unreadable
                                  ? t.unreadable
                                  : marks.length > 0
                                    ? marks.join(" · ")
                                    : entry.width > 0
                                      ? `${result?.width ?? entry.width}×${result?.height ?? entry.height}`
                                      : " "}
                        </p>
                    </div>
                </div>
                <div className="pointer-events-none mt-2 flex h-5 items-center gap-1.5 border-line font-mono text-[0.6875rem] lg:mt-2.5 lg:border-t lg:pt-4">
                    {running && !isDone ? (
                        <span className={cn("label text-[0.625rem]", isCurrent ? "text-acc-tx" : "text-tx-3")}>
                            {run?.failed.includes(entry.id) ? t.failedMark : isCurrent ? t.stCompress : inRun ? t.queued : t.notSelected}
                        </span>
                    ) : (
                        <>
                            <span className="hidden text-tx-3 lg:inline">{formatBytes(entry.file.size, locale)}</span>
                            {isIncluded(entry) ? (
                                <>
                                    <ArrowRight className="hidden size-3 text-tx-3 lg:block" />
                                    <span className="truncate font-medium">
                                        {image
                                            ? formatBytes(image.blob.size, locale)
                                            : hasFailed(entry, settings, estimates)
                                              ? t.failedMark
                                              : "…"}
                                    </span>
                                    {image && (
                                        <Tag tone={change < 0 ? "ok" : "mute"} className="ml-auto px-1.5">
                                            {formatChange(change)}
                                        </Tag>
                                    )}
                                </>
                            ) : (
                                <span className="label ml-auto truncate text-[0.625rem] text-tx-3">
                                    {entry.unreadable ? "" : t.notSelected}
                                </span>
                            )}
                        </>
                    )}
                </div>
                <Meter
                    className="pointer-events-none mt-2 lg:mt-2.5"
                    value={image && (isIncluded(entry) || result) ? image.blob.size / entry.file.size : 0}
                    tone={change <= -20 ? "ok" : "mute"}
                />
                {phase === "edit" && (
                    <>
                        {!entry.unreadable && (
                            <button
                                type="button"
                                role="checkbox"
                                aria-checked={entry.selected}
                                aria-label={`${t.selectFile}: ${entry.file.name}`}
                                onClick={() => toggleSelected(entry.id)}
                                className="absolute top-0 left-0 flex size-9 items-center justify-center"
                            >
                                <span
                                    className={cn(
                                        "flex size-3.5 items-center justify-center border",
                                        entry.selected
                                            ? "border-acc bg-acc text-on-acc"
                                            : "border-white bg-black/40",
                                    )}
                                >
                                    {entry.selected && <Check className="size-3 animate-pop" strokeWidth={3.5} />}
                                </span>
                            </button>
                        )}
                        <div className="absolute top-1 right-1 hidden gap-0.5 group-focus-within:flex group-hover:flex">
                            <button
                                type="button"
                                title={`${t.rename} (F2)`}
                                aria-label={`${t.rename}: ${entry.file.name}`}
                                onClick={startRename}
                                className="flex size-6 items-center justify-center rounded-sm bg-raise text-tx-2 hover:text-tx"
                            >
                                <PenLine className="size-3" />
                            </button>
                            <button
                                type="button"
                                title={t.removeFile}
                                aria-label={`${t.removeFile}: ${entry.file.name}`}
                                onClick={() => withTransition("list", () => removeEntries([entry.id]))}
                                className="flex size-6 items-center justify-center rounded-sm bg-raise text-tx-2 hover:text-err"
                            >
                                <X className="size-3.5" />
                            </button>
                        </div>
                    </>
                )}
            </div>
        </li>
    );
}

export function FileTray({ onAdd }: { onAdd: () => void }) {
    const { locale } = useAppProvider();
    const t = useText(imageMessages);
    const entries = useImageStore((state) => state.entries);
    const settings = useImageStore((state) => state.settings);
    const estimates = useImageStore((state) => state.estimates);
    const phase = useImageStore((state) => state.phase);
    const run = useImageStore((state) => state.run);
    const results = useImageStore((state) => state.results);

    const included = entries.filter(isIncluded);
    const selectable = entries.filter((entry) => !entry.unreadable);
    const allSelected = included.length === selectable.length && included.length > 0;
    const totals = getTotals(included, settings, estimates);
    const summary = run
        ? format(t.ofCount, { i: run.done.length, n: run.ids.length })
        : phase === "results"
          ? `${plural(locale, results.length, t.fileCount)} · ${formatBytes(results.reduce((sum, item) => sum + item.blob.size, 0), locale)}`
          : entries.length === 0
            ? t.noFiles
            : [
                  format(t.selectedOf, { i: included.length, n: entries.length }),
                  included.length > 0 &&
                      `${formatBytes(totals.before, locale)}${totals.after === null ? "" : ` → ${formatBytes(totals.after, locale)}`}`,
              ]
                  .filter(Boolean)
                  .join(" · ");

    return (
        <section
            aria-label={t.files}
            className="shrink-0 border-line bg-bg pt-2 pb-3 lg:border-t lg:pt-2.5 lg:pb-4"
        >
            <div className="flex h-7 items-center gap-4 px-4 lg:px-5">
                <h2 className="label font-semibold">{t.files}</h2>
                <p className="min-w-0 truncate font-mono text-[0.6875rem] text-tx-3">{summary}</p>
                {phase === "edit" && entries.length > 0 && (
                    <div className="ml-auto flex shrink-0">
                        <button
                            type="button"
                            title={allSelected ? t.deselectAll : t.selectAll}
                            onClick={() => selectAll(!allSelected)}
                            className="label flex h-7 items-center gap-2 px-2 text-[0.625rem] text-tx-2 hover:text-tx"
                        >
                            <Check className="size-3.5" />
                            <span className="hidden sm:inline">{allSelected ? t.deselectAll : t.selectAll}</span>
                        </button>
                        <button
                            type="button"
                            title={t.removeSelected}
                            aria-label={t.removeSelected}
                            disabled={included.length === 0}
                            onClick={() => withTransition("list", () => removeEntries(included.map((entry) => entry.id)))}
                            className="label flex h-7 items-center gap-2 px-2 text-[0.625rem] text-tx-2 hover:text-err disabled:opacity-40"
                        >
                            <Trash2 className="size-3.5" />
                            <span className="hidden sm:inline">{t.removeSelected}</span>
                        </button>
                    </div>
                )}
            </div>
            <ul className="no-scrollbar flex gap-3 overflow-x-auto px-5 pt-2 pb-1.5 lg:[scrollbar-width:thin]">
                {entries.map((entry, index) => (
                    <FileCard key={entry.id} entry={entry} index={index} />
                ))}
                {entries.length === 0 &&
                    [1, 2, 3, 4].map((n) => (
                        <li
                            key={n}
                            aria-hidden
                            className="hidden h-33 w-53.5 shrink-0 rounded-md border border-dashed border-line-2 p-2.5 lg:block"
                        >
                            <span className="label text-[0.625rem] text-tx-3">0{n}</span>
                            <div className="mt-1 flex gap-3">
                                <i className="h-10 w-18 rounded-sm bg-raise" />
                                <div className="flex-1 space-y-2 pt-1.5">
                                    <i className="block h-1.5 rounded-full bg-raise" />
                                    <i className="block h-1.5 w-2/3 rounded-full bg-raise" />
                                </div>
                            </div>
                        </li>
                    ))}
                {entries.length > 0 && phase === "edit" && (
                    <li className="shrink-0">
                        <button
                            type="button"
                            onClick={onAdd}
                            className="flex h-full w-32 flex-col items-center justify-center gap-1.5 rounded-md border border-dashed border-line-3 text-center transition-colors hover:bg-raise lg:w-35"
                        >
                            <Plus className="size-5 text-tx-2" />
                            <span className="text-xs font-medium">{t.addFiles}</span>
                            <span className="label hidden text-[0.5625rem] text-tx-3 lg:block">{t.addHint}</span>
                        </button>
                    </li>
                )}
            </ul>
        </section>
    );
}
