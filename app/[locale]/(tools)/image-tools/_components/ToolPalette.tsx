"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { Kbd } from "@/components/hud";
import { imageMessages } from "@/lib/i18n/image";
import { type Tool, useImageStore } from "@/lib/image/store";
import { cn } from "@/lib/utils";
import {
    Brush,
    Columns2,
    Crop,
    Eraser,
    type LucideIcon,
    Maximize2,
    MousePointer2,
    Type,
    ZoomIn,
    ZoomOut,
} from "lucide-react";
import { openTool, useUi } from "./uiState";

function PaletteButton({
    icon: Icon,
    label,
    shortcut,
    active,
    disabled,
    onClick,
}: {
    icon: LucideIcon;
    label: string;
    shortcut?: string;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            aria-pressed={active}
            aria-keyshortcuts={shortcut}
            disabled={disabled}
            onClick={onClick}
            className={cn(
                "group relative flex size-10 items-center max-[429px]:size-9 max-[379px]:size-8 justify-center rounded-sm transition-[color,background-color,scale] duration-120 active:scale-92 disabled:text-tx-3 disabled:opacity-50",
                active ? "bg-act text-act-ic" : "text-tx-2 hover:bg-raise hover:text-tx",
            )}
        >
            <Icon className={cn("size-4 transition-[scale] duration-240 ease-out", active && "scale-115")} />
            <span
                className={cn(
                    "pointer-events-none absolute left-full z-20 ml-3 hidden h-7 min-w-28 items-center justify-between gap-3 border border-line-2 bg-raise px-2.5 text-xs font-medium whitespace-nowrap text-tx shadow-float",
                    "animate-fade lg:group-hover:flex lg:group-focus-visible:flex",
                )}
            >
                {label}
                {shortcut && <Kbd>{shortcut}</Kbd>}
            </span>
        </button>
    );
}

export function ToolPalette({
    zoom,
    onZoom,
    onFit,
    className,
}: {
    zoom: number;
    onZoom: (zoom: number) => void;
    onFit: () => void;
    className?: string;
}) {
    const t = useText(imageMessages);
    const tool = useImageStore((state) => state.tool);
    const locked = useImageStore((state) => state.phase !== "edit");
    /** Finished images are only looked at. */
    const viewOnly = useImageStore((state) => state.phase === "results");
    const paintTool = useUi((state) => state.paintTool);
    /** These have their own buttons; the brush and lines share one. */
    const own = paintTool === "eraser" || paintTool === "text";
    const tools: { id: Tool; icon: LucideIcon; label: string; key: string }[] = [
        { id: "preview", icon: MousePointer2, label: t.toolPreview, key: "V" },
        { id: "crop", icon: Crop, label: t.toolCrop, key: "C" },
        { id: "compare", icon: Columns2, label: t.toolCompare, key: "X" },
        { id: "draw", icon: Brush, label: t.toolDraw, key: "B" },
    ];
    return (
        <div
            role="toolbar"
            className={cn(
                "z-20 flex items-center rounded-md border border-line-2 bg-card p-0.5 shadow-float",
                className,
            )}
        >
            {!viewOnly && (
                <>
                    {tools.map(({ id, icon, label, key }) => (
                        <PaletteButton
                            key={id}
                            icon={icon}
                            label={label}
                            shortcut={key}
                            active={tool === id && !locked && !(id === "draw" && own)}
                            disabled={locked}
                            onClick={() => openTool(id, id === "draw" && own ? "brush" : undefined)}
                        />
                    ))}
                    <PaletteButton
                        icon={Type}
                        label={t.text}
                        shortcut="T"
                        active={tool === "draw" && paintTool === "text" && !locked}
                        disabled={locked}
                        onClick={() => openTool("draw", "text")}
                    />
                    <PaletteButton
                        icon={Eraser}
                        label={t.eraser}
                        shortcut="E"
                        active={tool === "draw" && paintTool === "eraser" && !locked}
                        disabled={locked}
                        onClick={() => openTool("draw", "eraser")}
                    />
                    <i className="mx-1 h-6 w-px bg-line-2 lg:mx-0 lg:my-1 lg:h-px lg:w-6" />
                </>
            )}
            <PaletteButton icon={ZoomIn} label={t.zoomIn} onClick={() => onZoom(zoom * 1.25)} />
            <PaletteButton icon={ZoomOut} label={t.zoomOut} onClick={() => onZoom(zoom / 1.25)} />
            <PaletteButton icon={Maximize2} label={t.zoomFit} onClick={onFit} />
        </div>
    );
}
