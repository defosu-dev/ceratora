"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { Brackets } from "@/components/hud";
import { format } from "@/lib/i18n";
import { svgMessages } from "@/lib/i18n/code";
import { getAlt } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Grid3x3, Minus, Plus } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";

type Backdrop = "checker" | "light" | "dark";
const BACKDROPS: Record<Backdrop, string> = {
    checker: "checker",
    light: "bg-white",
    dark: "bg-[#0b0c0e]",
};
const MIN_ZOOM = 0.02;
const MAX_ZOOM = 64;
/** Free space around the drawing when it fits the window. */
const MARGIN = 160;
/** A cell smaller than this on the screen is just noise. */
const MIN_CELL = 6;

/** A drawing on a backdrop with zoom and a pixel grid. */
export function ArtView({
    url,
    width,
    height,
    label,
    showSize,
    padding = 0,
    children,
}: {
    url: string | null;
    width: number;
    height: number;
    /** A small caption over the drawing. */
    label?: string;
    showSize?: boolean;
    /** Marked space on each side as a part of the smaller side. */
    padding?: number;
    children?: ReactNode;
}) {
    const t = useText(svgMessages);
    const frame = useRef<HTMLDivElement>(null);
    const [room, setRoom] = useState({ width: 0, height: 0 });
    const [backdrop, setBackdrop] = useState<Backdrop>("checker");
    const [hasGrid, setHasGrid] = useState(false);
    /** Null keeps the whole drawing in view. */
    const [picked, setPicked] = useState<number | null>(null);

    useEffect(() => {
        const element = frame.current;
        if (!element) return;
        const observer = new ResizeObserver(() =>
            setRoom({ width: element.clientWidth, height: element.clientHeight }),
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const fit = Math.max(
        MIN_ZOOM,
        Math.min(
            Math.max(80, room.width - MARGIN) / width,
            Math.max(80, room.height - MARGIN) / height,
            MAX_ZOOM,
        ),
    );
    const zoom = picked ?? fit;
    const step = (factor: number) => setPicked(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * factor)));
    const shown = { width: width * zoom, height: height * zoom };
    const gap = Math.min(shown.width, shown.height) * padding;
    // Big drawings get a grid of 2, 4, 8… units.
    let cell = zoom;
    while (cell < MIN_CELL) cell *= 2;

    return (
        <div className={cn("absolute inset-0", BACKDROPS[backdrop])}>
            <div ref={frame} className="size-full overflow-auto">
                {url && (
                    <div className="flex size-max min-h-full min-w-full items-center justify-center p-12">
                        <div className="relative shrink-0" style={shown}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt={getAlt(t.preview)} draggable={false} className="size-full" />
                            {hasGrid && (
                                <i
                                    aria-hidden
                                    className="absolute inset-0 border border-tx-3/60 bg-[linear-gradient(to_right,var(--tx-3)_1px,transparent_1px),linear-gradient(to_bottom,var(--tx-3)_1px,transparent_1px)] opacity-40"
                                    style={{ backgroundSize: `${cell}px ${cell}px` } as CSSProperties}
                                />
                            )}
                            {gap > 0 && <i aria-hidden className="absolute border border-dashed border-acc" style={{ inset: gap }} />}
                            <Brackets size={11} offset={8} className={backdrop === "light" ? "text-black" : backdrop === "dark" ? "text-white" : "text-tx"} />
                            {label && (
                                <span className={cn("label absolute -top-7 left-0 text-[0.5625rem] whitespace-nowrap", backdrop === "light" ? "text-black/60" : backdrop === "dark" ? "text-white/60" : "text-tx-3")}>
                                    {label}
                                </span>
                            )}
                            {showSize && (
                                <>
                                    <span className="label absolute -top-8 left-1/2 -translate-x-1/2 rounded-xs border border-line-2 bg-card px-2 py-0.5 text-[0.5625rem] whitespace-nowrap">
                                        {width} px
                                    </span>
                                    <span className="label absolute top-1/2 left-full ml-4 -translate-y-1/2 rounded-xs border border-line-2 bg-card px-2 py-0.5 text-[0.5625rem]">
                                        {height}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </div>
            {children}
            {url && (
                <>
                    <div role="radiogroup" aria-label={t.previewBackground} className="absolute top-3 right-3.5 flex gap-1.5">
                        {(Object.keys(BACKDROPS) as Backdrop[]).map((name) => (
                            <button
                                key={name}
                                type="button"
                                role="radio"
                                aria-checked={backdrop === name}
                                aria-label={`${t.previewBackground}: ${{ checker: t.transparent, light: "#FFFFFF", dark: "#0B0C0E" }[name]}`}
                                onClick={() => setBackdrop(name)}
                                className={cn("size-5.5 rounded-xs border", BACKDROPS[name], backdrop === name ? "border-acc outline outline-acc" : "border-line-3")}
                            />
                        ))}
                    </div>
                    <div className="absolute bottom-4 left-1/2 flex h-9 -translate-x-1/2 items-center rounded-sm border border-line-2 bg-panel px-1 shadow-float">
                        <button type="button" aria-label={t.zoomOut} title={t.zoomOut} onClick={() => step(1 / 1.5)} className="flex size-8 items-center justify-center text-tx-2 hover:text-tx">
                            <Minus className="size-3.5" />
                        </button>
                        <span className="w-14 text-center font-mono text-xs font-medium">{Math.round(zoom * 100)}%</span>
                        <button type="button" aria-label={t.zoomIn} title={t.zoomIn} onClick={() => step(1.5)} className="flex size-8 items-center justify-center text-tx-2 hover:text-tx">
                            <Plus className="size-3.5" />
                        </button>
                        <i aria-hidden className="mx-1.5 h-4 w-px bg-line-2" />
                        <button type="button" aria-pressed={picked === null} onClick={() => setPicked(null)} className={cn("label h-8 px-1.5 text-[0.625rem] whitespace-nowrap hover:text-tx", picked === null ? "text-acc-tx" : "text-tx-2")}>
                            {t.fit}
                        </button>
                        <button type="button" aria-pressed={picked === 1} onClick={() => setPicked(1)} className={cn("label h-8 px-1.5 text-[0.625rem] hover:text-tx", picked === 1 ? "text-acc-tx" : "text-tx-2")}>
                            1:1
                        </button>
                        <i aria-hidden className="mx-1.5 h-4 w-px bg-line-2" />
                        <button
                            type="button"
                            aria-label={t.grid}
                            title={t.grid}
                            aria-pressed={hasGrid}
                            onClick={() => setHasGrid(!hasGrid)}
                            className={cn("flex size-7 items-center justify-center rounded-xs", hasGrid ? "bg-act text-on-act" : "text-tx-2 hover:text-tx")}
                        >
                            <Grid3x3 className="size-3.5" />
                        </button>
                    </div>
                    {showSize && (
                        <p className="label absolute top-4 left-3.5 text-[0.5625rem] text-tx-3">
                            {format(t.shownAt, { zoom: Math.round(zoom * 100), w: width, h: height })}
                        </p>
                    )}
                </>
            )}
        </div>
    );
}
