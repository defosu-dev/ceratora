"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { HudButton, Tag } from "@/components/hud";
import { CountBytes } from "@/components/hud/count";
import { formatBytes, formatChange, getChange } from "@/lib/files";
import { format, plural } from "@/lib/i18n";
import { imageMessages } from "@/lib/i18n/image";
import {
    cancelBatch,
    downloadResults,
    getRunProgress,
    isIncluded,
    startNewBatch,
    useImageStore,
} from "@/lib/image/store";
import { cn } from "@/lib/utils";
import { Check, Download, Plus, RotateCcw, X, Zap } from "lucide-react";
import { type ReactNode, useState } from "react";
import { getResultTotals } from "./BatchViews";
import { getTotals } from "./totals";
import { openTool } from "./uiState";
import { changeStrokes, editImages, useActiveEntry } from "@/lib/image/store";
import { CropUtils } from "@/lib/image/geometry";

/** Up to eight bars, one per file or per group of files. */
function Bars({ tones }: { tones: ("ok" | "mute" | "acc" | "off")[] }) {
    const shown = tones.slice(0, 8);
    const color = { ok: "bg-ok", mute: "bg-tx-3", acc: "bg-acc", off: "bg-line-2" };
    return (
        <div aria-hidden className="mt-2 hidden gap-1 lg:flex">
            {shown.map((tone, i) => (
                <i key={i} className={cn("h-1 flex-1 rounded-full transition-colors duration-500", color[tone])} />
            ))}
        </div>
    );
}

/** What comes out, and the main button. Fixed at the bottom. */
export function SummaryBar({ onProcess, mobile }: { onProcess: () => void; mobile?: boolean }) {
    const { locale } = useAppProvider();
    const t = useText(imageMessages);
    const phase = useImageStore((state) => state.phase);
    const tool = useImageStore((state) => state.tool);
    const entries = useImageStore((state) => state.entries);
    const settings = useImageStore((state) => state.settings);
    const estimates = useImageStore((state) => state.estimates);
    const results = useImageStore((state) => state.results);
    const run = useImageStore((state) => state.run);
    const active = useActiveEntry();
    const [saving, setSaving] = useState(false);

    const included = entries.filter(isIncluded);

    let title = t.youGet;
    let value: ReactNode = "–";
    let hint = "";
    let change: number | null = null;
    let tones: ("ok" | "mute" | "acc" | "off")[] = ["off", "off", "off", "off"];
    let buttons: ReactNode;

    if (phase === "processing" && run) {
        title = t.progress;
        value = `${Math.round(getRunProgress(run) * 100)}%`;
        hint = format(t.ofCount, { i: run.done.length + run.failed.length, n: run.ids.length });
        tones = run.ids.map((id) => (run.done.includes(id) ? "ok" : run.failed.includes(id) ? "mute" : id === run.current ? "acc" : "off"));
        buttons = (
            <HudButton kind="dashed" size="lg" icon={X} className="w-full" onClick={cancelBatch}>{t.cancel}</HudButton>
        );
    } else if (phase === "results") {
        const totals = getResultTotals(results);
        title = t.yourFiles;
        value = <CountBytes value={totals.after} />;
        change = totals.change;
        hint = format(t.fromTotal, { size: formatBytes(totals.before, locale), files: plural(locale, results.length, t.fileCount) });
        tones = results.map((result) => (getChange(result.originalSize, result.blob.size) <= -20 ? "ok" : "mute"));
        buttons = (
            <div className="flex gap-2.5">
                <HudButton kind="dashed" size="lg" icon={Plus} className="min-w-0 flex-1 px-2" onClick={startNewBatch}>{t.newBatch}</HudButton>
                <HudButton
                    kind="primary"
                    size="lg"
                    icon={Download}
                    disabled={saving}
                    className="min-w-0 flex-1 px-2"
                    onClick={() => {
                        setSaving(true);
                        void downloadResults().finally(() => setSaving(false));
                    }}
                >
                    {results.length === 1 ? t.download : settings.downloadAs === "zip" ? t.downloadZip : t.downloadFiles}
                </HudButton>
            </div>
        );
    } else if (mobile && (tool === "crop" || tool === "draw") && active) {
        const area = CropUtils.getArea(active.width, active.height, active.edits.crop);
        const isCrop = tool === "crop";
        title = isCrop ? t.cropped : t.drawing;
        value = isCrop
            ? `${area.width} × ${area.height}`
            : plural(locale, active.edits.strokes.length, t.drawMark);
        hint = !isCrop
            ? active.file.name
            : active.edits.cropAspect === "free" ? t.free : active.edits.cropAspect === "original" ? t.asOriginal : active.edits.cropAspect;
        buttons = (
            <div className="flex gap-2.5">
                <HudButton kind="dashed" size="lg" icon={RotateCcw} className="flex-1" onClick={() => isCrop ? editImages("one", () => ({ crop: null, cropAspect: "free" })) : changeStrokes(() => [])}>{t.clear}</HudButton>
                <HudButton kind="primary" size="lg" icon={Check} className="flex-1" onClick={() => openTool("preview")}>{t.done}</HudButton>
            </div>
        );
    } else {
        if (included.length > 0) {
            const totals = getTotals(included, settings, estimates);
            value = totals.files.length === 0 ? "–" : totals.after === null ? t.calculating : <CountBytes value={totals.after} />;
            change = totals.after === null ? null : getChange(totals.before, totals.after);
            hint = format(t.fromTotal, { size: formatBytes(totals.before, locale), files: plural(locale, totals.files.length, t.fileCount) });
            tones = totals.images.map((image, i) =>
                !image ? "off" : getChange(totals.files[i].file.size, image.blob.size) <= -20 ? "ok" : "mute",
            );
        } else {
            hint = entries.length === 0 ? t.addToSee : t.selectToSee;
        }
        buttons = (
            <HudButton kind="primary" size="lg" icon={Zap} disabled={included.length === 0} className="w-full" onClick={onProcess}>
                {included.length > 0
                    ? plural(locale, included.length, t.process)
                    : entries.length === 0
                      ? t.addFirst
                      : t.selectFirst}
            </HudButton>
        );
    }

    return (
        <div className={cn(mobile ? "border-t border-line bg-panel px-4 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))]" : "px-5 pt-3 pb-4")}>
            <div className="mb-3 lg:mb-3.5 lg:rounded-md lg:border lg:border-line-2 lg:bg-card lg:px-4 lg:py-3">
                <p className="label hidden text-[0.625rem] text-tx-3 lg:block">{title}</p>
                <div className="flex items-center justify-between gap-3">
                    <p className="truncate font-mono text-lg font-medium lg:text-[1.75rem] lg:leading-10" aria-live="polite">{value}</p>
                    {change !== null && <Tag tone={change < 0 ? "ok" : "mute"}>{formatChange(change)}</Tag>}
                </div>
                <p className="truncate font-mono text-[0.6875rem] text-tx-3 lg:text-xs">{hint}</p>
                <Bars tones={tones} />
            </div>
            {buttons}
        </div>
    );
}
