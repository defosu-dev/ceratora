"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { Brackets, HudButton, Kbd, Segmented, Tag } from "@/components/hud";
import { downloadBlob, formatBytes, formatChange, getChange } from "@/lib/files";
import { format } from "@/lib/i18n";
import { imageMessages } from "@/lib/i18n/image";
import { shellMessages } from "@/lib/i18n/shell";
import { CropUtils } from "@/lib/image/geometry";
import { compose, finish, getOutputSize } from "@/lib/image/render";
import {
    editImages,
    type Entry,
    getCurrentEstimate,
    getJobKey,
    getRenderOptions,
    hasFailed,
    retryEstimate,
    selectAll,
    useActiveEntry,
    useImageStore,
    useOutputNames,
} from "@/lib/image/store";
import { FORMAT_LABELS } from "@/lib/image/settings";
import type { RenderOptions } from "@/lib/image/types";
import { Ruler } from "@/components/hud/ruler";
import { getAlt } from "@/lib/site";
import { cn } from "@/lib/utils";
import {
    ArrowLeft,
    ArrowLeftRight,
    ArrowRight,
    Brush,
    Type,
    Check,
    Columns2,
    Download,
    Loader2,
    type LucideIcon,
    Move,
    PenLine,
} from "lucide-react";
import { type PointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { usePreviewImages } from "../_hooks/usePreviewImages";
import { useZoomViewport } from "../_hooks/useZoomViewport";
import { CropEditor } from "./CropEditor";
import { DrawView } from "./DrawView";
import { ToolPalette } from "./ToolPalette";
import { type CompareView, openTool, uiStore, useUi } from "./uiState";


export function getFormatName(file: File) {
    const name =
        file.type
            .split("/")
            .pop()
            ?.replace(/\+xml$|^x-/, "") ||
        // Windows doesn't know some types, such as HEIC.
        /\.(\w+)$/.exec(file.name)?.[1] ||
        "?";
    return name === "webp" ? "WebP" : name.replace("jpeg", "jpg").toUpperCase();
}

type Drawable = ImageBitmap | OffscreenCanvas;

/** Shows an image that is already in memory. */
function Pixels({ image, alt, className, onAnimationEnd }: { image: Drawable; alt: string; className?: string; onAnimationEnd?: () => void }) {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = ref.current;
        if (!canvas || image.width === 0) return;
        canvas.width = image.width;
        canvas.height = image.height;
        canvas.getContext("2d")!.drawImage(image, 0, 0);
    }, [image]);
    return <canvas ref={ref} role="img" aria-label={alt} onAnimationEnd={onAnimationEnd} className={cn("absolute inset-0 size-full", className)} />;
}

function useElementSize() {
    const [element, ref] = useState<HTMLElement | null>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    useEffect(() => {
        if (!element) return;
        const observer = new ResizeObserver(() =>
            setSize({ width: element.offsetWidth, height: element.offsetHeight }),
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [element]);
    return [ref, size] as const;
}

function useBlobUrl(blob: Blob | undefined) {
    const [url, setUrl] = useState<string | null>(null);
    useEffect(() => {
        if (!blob) return;
        const next = URL.createObjectURL(blob);
        // The URL has to be made and freed together with the blob.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUrl(next);
        return () => {
            URL.revokeObjectURL(next);
            setUrl(null);
        };
    }, [blob]);
    return url;
}

const COMPARE_LABEL = "label absolute top-3 truncate rounded-sm border bg-black/75 px-2 py-1 text-[0.625rem]";

interface CompareProps {
    before: ReactNode;
    after: ReactNode;
    beforeLabel: string;
    afterLabel: string;
}

/** The original and the result, one at a time or both. */
function CompareImages({ view, ...images }: CompareProps & { view: CompareView }) {
    if (view === "line") return <CompareLine {...images} />;
    const isBefore = view === "before";
    return (
        <>
            {/* Both stay drawn, so switching takes no time. */}
            {images.after}
            <div className={cn("checker absolute inset-0", !isBefore && "invisible")}>{images.before}</div>
            <span className={cn(COMPARE_LABEL, "left-3 max-w-[90%] max-sm:hidden", isBefore ? "border-white/20 text-white" : "border-acc text-[#ff7a3d]")}>
                {isBefore ? images.beforeLabel : images.afterLabel}
            </span>
        </>
    );
}

/** Original on the left, result on the right of a line that can be dragged. */
function CompareLine({
    before,
    after,
    beforeLabel,
    afterLabel,
}: CompareProps) {
    const t = useText(imageMessages);
    const ref = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState(50);
    const move = (e: PointerEvent) => {
        const rect = ref.current!.getBoundingClientRect();
        const next = ((e.clientX - rect.left) / rect.width) * 100;
        setPosition(Math.min(100, Math.max(0, next)));
    };

    // The arrows work without focusing the line first.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            if (e.target instanceof Element && e.target.closest("input, textarea, [role=slider], [role=menu]")) return;
            e.preventDefault();
            const step = (e.shiftKey ? 10 : 2) * (e.key === "ArrowLeft" ? -1 : 1);
            setPosition((value) => Math.min(100, Math.max(0, value + step)));
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    return (
        <div
            ref={ref}
            className="absolute inset-0 cursor-ew-resize touch-none select-none"
            onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                move(e);
            }}
            onPointerMove={(e) => e.buttons & 1 && move(e)}
        >
            <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
                {before}
            </div>
            <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${position}%)` }}>
                {after}
            </div>
            <span className={cn(COMPARE_LABEL, "left-3 max-w-[45%] border-white/20 text-white")}>
                {beforeLabel}
            </span>
            <span className={cn(COMPARE_LABEL, "right-3 max-w-[45%] border-acc text-[#ff7a3d]")}>
                {afterLabel}
            </span>
            <div
                role="slider"
                tabIndex={0}
                aria-label={t.compareLine}
                aria-valuenow={Math.round(position)}
                aria-valuemin={0}
                aria-valuemax={100}
                onKeyDown={(e) => {
                    const step = { ArrowLeft: -2, ArrowRight: 2 }[e.key];
                    if (!step) return;
                    e.preventDefault();
                    setPosition((value) => Math.min(100, Math.max(0, value + step)));
                }}
                className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-acc"
                style={{ left: `${position}%` }}
            >
                <span className="absolute top-1/2 left-1/2 flex size-9 -translate-1/2 items-center justify-center rounded-full bg-acc text-on-acc">
                    <ArrowLeftRight className="size-4" />
                </span>
            </div>
        </div>
    );
}

function Hint({
    icon: Icon,
    keys,
    children,
    ...props
}: {
    icon: LucideIcon;
    keys?: string[];
    children: ReactNode;
    onClick?: () => void;
    onPointerDown?: () => void;
    onPointerUp?: () => void;
    onPointerLeave?: () => void;
}) {
    const isButton = Boolean(props.onClick || props.onPointerDown);
    const Tag_ = isButton ? "button" : "span";
    return (
        <Tag_
            {...(isButton && { type: "button" as const })}
            {...props}
            className={cn(
                "flex h-7.5 shrink-0 items-center gap-2 rounded-sm border border-line-2 bg-card px-2.5 text-xs text-tx-2 select-none",
                isButton && "transition-colors hover:border-line-3 hover:text-tx",
            )}
        >
            <Icon className="size-3.5" />
            {children}
            <span className="hidden gap-1 lg:flex">
                {keys?.map((key) => (
                    <Kbd key={key}>{key}</Kbd>
                ))}
            </span>
        </Tag_>
    );
}

const plain = (options: RenderOptions): RenderOptions => ({
    ...options,
    cornerRadius: 0,
    strokes: [],
    background: { ...options.background, removed: false },
    matte: null,
});

/** The work area with the active image. */
export function Stage() {
    const { locale } = useAppProvider();
    const t = useText(imageMessages);
    const shell = useText(shellMessages);
    const active = useActiveEntry();
    const entries = useImageStore((state) => state.entries);
    const settings = useImageStore((state) => state.settings);
    const estimates = useImageStore((state) => state.estimates);
    const chosenTool = useImageStore((state) => state.tool);
    const phase = useImageStore((state) => state.phase);
    const run = useImageStore((state) => state.run);
    const names = useOutputNames();
    const { paintTool, cropScope, peeking, renamingId, compareView } = useUi((state) => state);

    const running = phase === "processing" && run !== null;
    const entry: Entry | null = running ? (entries.find((e) => e.id === run.current) ?? active) : active;
    /** A finished image, opened from the list of results. */
    const result = useImageStore((state) => state.results.find((item) => item.id === entry?.id));
    const tool = running ? "preview" : result ? "compare" : chosenTool;

    const { photo, cutout, isRemoving, removeFailed, retry } = usePreviewImages(entry);
    const [headRef, head] = useElementSize();
    const [footRef, foot] = useElementSize();
    const [freeRef, free] = useElementSize();
    const { zoom, zoomTo, reset, attach, contentRef, panHandlers } = useZoomViewport({
        min: 0.25,
        max: 16,
    });
    useEffect(() => reset(), [entry?.id, reset]);

    const options = entry && getRenderOptions(entry, settings);
    const optionsKey = JSON.stringify(options);
    const scale = photo && entry ? photo.width / entry.width : 1;
    const editsWhole = tool === "crop" || tool === "draw";

    // The pixels for the current tool, computed from the screen-sized copy.
    const shown = useMemo<Drawable | null>(() => {
        if (!photo || !options) return null;
        if (tool === "draw") {
            return compose(photo, cutout, { ...options, strokes: [] }, scale);
        }
        const composed = compose(photo, cutout, options, scale);
        return tool === "crop" ? composed : finish(composed, options, scale);
        // optionsKey stands for options.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [photo, cutout, optionsKey, tool, scale]);

    // When the background goes or returns, the picture before it stays for a
    // moment. The subject is the same in both, so only the background moves.
    const isCut = Boolean(options?.background.removed && cutout);
    const [last, setLast] = useState({ id: entry?.id, isCut, shown });
    const [leaving, setLeaving] = useState<Drawable | null>(null);
    if (last.shown !== shown || last.isCut !== isCut) {
        setLast({ id: entry?.id, isCut, shown });
        const isSwitch = last.isCut !== isCut && last.id === entry?.id && tool === "preview";
        setLeaving(isSwitch && shown && last.shown?.width === shown.width && last.shown.height === shown.height ? last.shown : null);
    }

    const needsBefore = tool === "compare" || peeking;
    const before = useMemo<Drawable | null>(
        () => (photo && options && needsBefore ? finish(photo, plain(options), scale) : null),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [photo, optionsKey, scale, needsBefore],
    );

    const estimate = entry && getCurrentEstimate(entry, settings, estimates);
    const failed = entry !== null && hasFailed(entry, settings, estimates);
    const afterUrl = useBlobUrl(tool === "compare" ? estimate?.blob : undefined);

    // A change can't be seen on the original, so the result comes back.
    const jobKey = entry && `${entry.id} ${getJobKey(entry, settings)}`;
    const lastJob = useRef(jobKey);
    useEffect(() => {
        const isSameImage = lastJob.current?.split(" ")[0] === jobKey?.split(" ")[0];
        if (isSameImage && lastJob.current !== jobKey && uiStore.get().compareView === "before") uiStore.set({ compareView: "after" });
        lastJob.current = jobKey;
    }, [jobKey]);

    if (!entry || !options) return null;

    const output = getOutputSize(entry, options);
    const natural = editsWhole ? { width: entry.width, height: entry.height } : output;
    const isReady = entry.width > 0;
    const available = {
        width: Math.max(80, free.width - 16),
        height: Math.max(80, free.height - 16),
    };
    const fit = Math.min(1, available.width / (natural.width || 1), available.height / (natural.height || 1));
    const width = Math.max(1, natural.width * fit * zoom);
    const height = Math.max(1, natural.height * fit * zoom);

    // The image fits between the texts, and goes under them when enlarged.
    const space = { top: head.height + 28, bottom: foot.height + 20 };
    const isCovering = width > free.width || height > free.height;
    const plate = cn(
        "pointer-events-auto rounded-sm border border-transparent px-2.5 py-1.5 transition-colors",
        isCovering && "border-line-2 bg-card shadow-float",
    );

    const area = CropUtils.getArea(entry.width, entry.height, entry.edits.crop);
    const isRenaming = renamingId === entry.id;
    const name = names.get(entry.id)?.full ?? entry.file.name;
    const index = entries.indexOf(entry);

    const tag: { tone: "acc" | "mute" | "ok" | "err"; text: string } = running
        ? {
              tone: "acc",
              text: format(t.working, {
                  i: Math.min(run.done.length + run.failed.length + 1, run.ids.length),
                  n: run.ids.length,
              }),
          }
        : entry.unreadable
          ? { tone: "err", text: t.unreadable }
          : isRenaming
            ? { tone: "acc", text: t.rename }
            : tool === "crop"
              ? {
                    tone: "acc",
                    text: `${t.cropping} · ${cropScope === "one" ? t.thisImage : format(t.allSelected, { n: entries.filter((e) => e.selected).length })}`,
                }
              : tool === "compare"
                ? { tone: "acc", text: t.comparing }
                : tool === "draw"
                  ? { tone: "acc", text: t.drawing }
                  : !entry.selected
                    ? { tone: "mute", text: t.notSelected }
                    : cutout
                      ? { tone: "ok", text: t.bgRemoved }
                      : { tone: "mute", text: format(t.previewing, { i: index + 1, n: entries.length }) };

    /** The original and the result can be switched here. */
    const canCompare = !running && !isRenaming && isReady && entry.selected && (tool === "preview" || tool === "compare");

    const formatLabel = FORMAT_LABELS[settings.format];
    const qualityLabel =
        estimate?.adjusted === "kept"
            ? ` · ${t.keptMark}`
            : settings.format === "png" && estimate?.quality === 100
            ? ""
            : estimate
              ? ` ${Math.round(estimate.quality)}%`
              : "";
    const change = estimate ? getChange(entry.file.size, estimate.blob.size) : 0;

    const holdHint = (
        <Hint
            icon={Columns2}
            keys={[shell.space]}
            onPointerDown={() => uiStore.set({ peeking: true })}
            onPointerUp={() => uiStore.set({ peeking: false })}
            onPointerLeave={() => uiStore.set({ peeking: false })}
        >
            {t.hintHold}
        </Hint>
    );
    const downloadButton = result && (
        <HudButton size="sm" icon={Download} onClick={() => downloadBlob(result.blob, result.name)}>
            {t.download}
        </HudButton>
    );

    return (
        <div className="stage relative min-h-0 flex-1 overflow-hidden">
            <ToolPalette
                zoom={zoom}
                onZoom={zoomTo}
                onFit={reset}
                className="absolute top-5 left-5 hidden flex-col py-0.5 lg:flex"
            />
            <div
                ref={headRef}
                className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 px-1.5 pt-1.5 lg:px-23.5 lg:pt-3.5"
            >
                <div className={cn(plate, "flex min-w-0 items-center gap-3.5")}>
                    {result && (
                        <HudButton size="sm" icon={ArrowLeft} onClick={() => uiStore.set({ reviewing: false })}>
                            {t.backToList}
                        </HudButton>
                    )}
                    <h2 className="min-w-0 truncate font-mono text-sm font-medium">
                        {result ? result.name : isRenaming || (phase === "edit" && entry.customName) ? name : entry.file.name}
                    </h2>
                    <Tag tone={tag.tone} className={cn(canCompare && "hidden sm:inline-flex")}>{tag.text}</Tag>
                </div>
                {canCompare && (
                    <Segmented<CompareView>
                        label={t.compareView}
                        value={peeking ? "before" : tool === "preview" ? "after" : compareView}
                        onChange={(next) => {
                            if (!result) openTool("compare");
                            uiStore.set({ compareView: next });
                        }}
                        options={[
                            { value: "before", label: t.before },
                            { value: "after", label: t.after },
                            { value: "line", label: t.lineView, icon: Columns2 },
                        ]}
                        className="pointer-events-auto grid shrink-0 auto-cols-fr grid-flow-col bg-card shadow-float [&_button]:h-9 [&_button]:px-2.5 lg:[&_button]:h-8 lg:[&_button]:px-3.5 max-lg:[&_svg]:hidden"
                    />
                )}
            </div>
            <div
                ref={freeRef}
                aria-hidden
                className="pointer-events-none invisible absolute inset-x-5 lg:right-12 lg:left-30"
                style={space}
            />

            {/* The image */}
            <div
                ref={attach}
                {...panHandlers}
                className={cn(
                    "absolute inset-0 overflow-auto [scrollbar-width:none]",
                    zoom > 1 && "cursor-grab active:cursor-grabbing",
                )}
            >
                <div
                    className="flex h-max min-h-full w-max min-w-full px-5 lg:pr-12 lg:pl-30"
                    style={{ paddingTop: space.top, paddingBottom: space.bottom }}
                >
                    {entry.unreadable ? (
                        <p className="m-auto max-w-sm text-center text-sm text-tx-2">{t.unreadableHint}</p>
                    ) : !isReady ? (
                        <Loader2 className="m-auto size-6 animate-spin text-tx-3" />
                    ) : (
                        <div
                            ref={contentRef}
                            className="relative m-auto shrink-0 shadow-float"
                            style={{ width, height }}
                        >
                            <Ruler length={natural.width} size={width} />
                            <div className="hidden lg:block">
                                <Ruler length={natural.height} size={height} vertical />
                            </div>
                            <div key={entry.id} className="checker absolute inset-0 animate-fade overflow-clip">
                                {!shown && entry.thumbUrl && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={entry.thumbUrl}
                                        alt={getAlt(entry.file.name)}
                                        className="absolute inset-0 size-full object-cover opacity-60 blur-sm"
                                    />
                                )}
                                {shown && tool === "draw" && !running ? (
                                    <DrawView image={shown} entry={entry} />
                                ) : shown && before && tool === "compare" ? (
                                    <CompareImages
                                        view={peeking ? "before" : compareView}
                                        before={<Pixels image={before} alt={getAlt(`${t.original}, ${entry.file.name}`)} />}
                                        beforeLabel={`${t.original} · ${formatBytes(entry.file.size, locale)}`}
                                        after={
                                            afterUrl ? (
                                                // A blob URL can't go through next/image.
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                    src={afterUrl}
                                                    alt={getAlt(`${t.after}, ${entry.file.name}`)}
                                                    draggable={false}
                                                    className="checker absolute inset-0 size-full"
                                                />
                                            ) : (
                                                <Pixels image={shown} alt={getAlt(`${t.after}, ${entry.file.name}`)} className="checker" />
                                            )
                                        }
                                        afterLabel={
                                            estimate
                                                ? `${formatLabel}${qualityLabel} · ${formatBytes(estimate.blob.size, locale)}`
                                                : t.calculating
                                        }
                                    />
                                ) : (
                                    tool !== "crop" &&
                                    shown && (
                                        <>
                                            {leaving && !isCut && <Pixels image={leaving} alt="" />}
                                            <Pixels
                                                image={peeking && before ? before : shown}
                                                alt={getAlt(entry.file.name)}
                                                className={cn(leaving && !isCut && "wipe-in")}
                                                onAnimationEnd={() => setLeaving(null)}
                                            />
                                            {leaving && isCut && !peeking && (
                                                <Pixels image={leaving} alt="" className="wipe-out" onAnimationEnd={() => setLeaving(null)} />
                                            )}
                                        </>
                                    )
                                )}
                                <span
                                    aria-hidden={!isRemoving}
                                    className={cn(
                                        "pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden bg-black/35 transition-[opacity,visibility] duration-500 ease-out",
                                        !isRemoving && "invisible opacity-0",
                                    )}
                                >
                                    <i
                                        className={cn(
                                            "absolute inset-y-0 left-0 w-1/2 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.22),transparent)]",
                                            isRemoving && "animate-[glow_2.4s_ease-in-out_infinite]",
                                        )}
                                    />
                                    <span className="label relative flex items-center gap-2 bg-black/75 px-3 py-2 text-white">
                                        <Loader2 className={cn("size-4", isRemoving && "animate-spin")} />
                                        {t.removingBg}
                                    </span>
                                </span>
                                {running && (
                                    <>
                                        <i className="absolute inset-0 bg-black/30" />
                                        <i className="absolute inset-x-0 h-0.5 animate-scan bg-acc" />
                                    </>
                                )}
                            </div>
                            {shown && tool === "crop" && !running && (
                                <CropEditor
                                    natural={natural}
                                    crop={entry.edits.crop ?? CropUtils.FULL}
                                    aspect={getAspectRatio(entry)}
                                    zoom={zoom}
                                    onZoomChange={zoomTo}
                                    areaLabel={t.cropBox}
                                    onChange={(crop) => applyCrop(entry, crop, cropScope)}
                                >
                                    <Pixels image={shown} alt={getAlt(entry.file.name)} />
                                </CropEditor>
                            )}
                            <Brackets className="text-tx" size={13} offset={7} />
                        </div>
                    )}
                </div>
            </div>

            <div ref={footRef} className="pointer-events-none absolute inset-x-0 bottom-0 z-10">
                {/* Before → after and what can be done here */}
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-1.5 pb-1.5 lg:px-23.5 lg:pb-3.5 [&>*]:pointer-events-auto">
                    <div className={cn(plate, "min-w-0")}>
                        {isRenaming ? (
                            <Pair before={[t.was, entry.file.name]} after={[t.willBe, name]} />
                        ) : tool === "crop" ? (
                            <Pair
                                before={[t.original, `${entry.width}×${entry.height}`]}
                                after={[t.cropped, `${area.width}×${area.height}`]}
                            />
                        ) : (
                            <Pair
                                before={[t.original, `${getFormatName(entry.file)} · ${formatBytes(entry.file.size, locale)}`]}
                                after={[
                                    running ? t.trying : t.after,
                                    !entry.selected && !running
                                        ? t.notSelected
                                        : running
                                          ? `${formatLabel}${run.quality && run.quality < 100 ? ` ${run.quality}%` : ""}`
                                          : estimate
                                            ? `${formatLabel}${qualityLabel} · ${formatBytes(estimate.blob.size, locale)}`
                                            : failed
                                              ? t.failedEstimate
                                              : `${formatLabel} · ${t.calculating}`,
                                ]}
                            >
                                {estimate && entry.selected && !running && (
                                    <Tag tone={change < 0 ? "ok" : "mute"}>{formatChange(change)}</Tag>
                                )}
                            </Pair>
                        )}
                    </div>
                    {removeFailed ? (
                        <HudButton
                            size="sm"
                            onClick={() => {
                                retry();
                                retryEstimate(entry.id);
                            }}
                        >
                            {t.retry}
                        </HudButton>
                    ) : running ? null : isRenaming ? (
                        <Hint icon={PenLine} keys={["F2"]}>
                            {t.hintRename}
                        </Hint>
                    ) : tool === "crop" ? (
                        <span className="hidden gap-2 lg:flex">
                            <Hint icon={Move}>{t.hintCrop}</Hint>
                            <Hint icon={Check} keys={["Enter"]} onClick={() => openTool("preview")}>
                                {t.done}
                            </Hint>
                        </span>
                    ) : tool === "compare" ? (
                        <span className="hidden items-center gap-2 lg:flex">
                            {compareView === "line" ? (
                                <Hint icon={ArrowLeftRight} keys={["←", "→"]}>
                                    {t.hintDrag}
                                </Hint>
                            ) : (
                                holdHint
                            )}
                            {downloadButton}
                        </span>
                    ) : tool === "draw" ? (
                        <span className="hidden lg:block">
                            {paintTool === "text" ? (
                                <Hint icon={Type}>{t.hintText}</Hint>
                            ) : (
                                <Hint icon={Brush} keys={["[", "]"]}>
                                    {t.hintDraw}
                                </Hint>
                            )}
                        </span>
                    ) : !entries.some((e) => e.selected) ? (
                        <Hint icon={Check} keys={["Ctrl A"]} onClick={() => selectAll()}>
                            {t.hintSelect}
                        </Hint>
                    ) : (
                        <span className="hidden lg:block">
                            {holdHint}
                        </span>
                    )}
                </div>
                <p
                    className={cn(plate, "pointer-events-none absolute bottom-3.5 left-2.5 hidden lg:block")}
                    lang={locale}
                >
                    <span className="label block text-[0.625rem] text-tx-3">{t.zoom}</span>
                    <span className="font-mono text-xs text-tx-2">{Math.round(fit * zoom * 100)}%</span>
                </p>
                {!running && (
                    <div className="flex items-center justify-center gap-3 pb-3 lg:hidden [&>*]:pointer-events-auto">
                        <ToolPalette zoom={zoom} onZoom={zoomTo} onFit={reset} />
                        {downloadButton}
                    </div>
                )}
            </div>
        </div>
    );
}

function Pair({
    before,
    after,
    children,
}: {
    before: [string, string];
    after: [string, string];
    children?: ReactNode;
}) {
    return (
        <div className="flex min-w-0 items-end gap-3">
            <div className="min-w-0">
                <p className="label text-[0.625rem] text-tx-3">{before[0]}</p>
                <p className="truncate font-mono text-[0.8125rem] text-tx-2">{before[1]}</p>
            </div>
            <ArrowRight className="mb-0.5 size-4 shrink-0 text-tx-3" />
            <div className="min-w-0">
                <p className="label text-[0.625rem] text-tx-3">{after[0]}</p>
                <p className="truncate font-mono text-[0.8125rem] font-medium">{after[1]}</p>
            </div>
            {children}
        </div>
    );
}

export const ASPECTS = [
    { id: "free", ratio: null },
    { id: "original", ratio: null },
    { id: "1:1", ratio: 1 },
    { id: "4:3", ratio: 4 / 3 },
    { id: "3:2", ratio: 3 / 2 },
    { id: "16:9", ratio: 16 / 9 },
    { id: "3:4", ratio: 3 / 4 },
    { id: "9:16", ratio: 9 / 16 },
] as const;

export function getAspectRatio(entry: Entry): number | null {
    const { cropAspect } = entry.edits;
    if (cropAspect === "original") return entry.width / entry.height;
    return ASPECTS.find((aspect) => aspect.id === cropAspect)?.ratio ?? null;
}

/** Sets a crop, matching its shape on the other images when asked. */
export function applyCrop(active: Entry, crop: NonNullable<Entry["edits"]["crop"]>, scope: "one" | "selected") {
    const { cropAspect } = active.edits;
    editImages(scope, (entry) => {
        if (entry.width === 0) return {};
        const own = entry.id === active.id ? crop : CropUtils.transfer(crop, active, entry);
        return { crop: CropUtils.isFull(own) ? null : own, cropAspect };
    });
}
