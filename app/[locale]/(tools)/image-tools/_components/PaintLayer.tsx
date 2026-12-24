"use client";

import { drawStroke, drawStrokes } from "@/lib/image/paint";
import type { PaintStroke, PaintTool } from "@/lib/image/types";
import { type PointerEvent, useEffect, useRef } from "react";

interface PaintLayerProps {
    /** The image without strokes. */
    image: CanvasImageSource & { width: number; height: number };
    alt: string;
    strokes: PaintStroke[];
    tool: PaintTool;
    color: string;
    /** Stroke width as a fraction of the image width. */
    size: number;
    onStroke: (stroke: PaintStroke) => void;
}

/** The image with its strokes; takes pointer input to add new ones. */
export function PaintLayer({
    image,
    alt,
    strokes,
    tool,
    color,
    size,
    onStroke,
}: PaintLayerProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const cursorRef = useRef<HTMLDivElement>(null);
    /** Committed strokes, rendered once; live strokes are drawn over it. */
    const baseRef = useRef<HTMLCanvasElement | null>(null);
    const strokeRef = useRef<PaintStroke | null>(null);
    const { width, height } = image;

    const present = (live?: PaintStroke) => {
        const ctx = canvasRef.current?.getContext("2d");
        const base = baseRef.current;
        if (!ctx || !base) return;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(base, 0, 0);
        if (live) drawStroke(ctx, live, width, height);
    };

    useEffect(() => {
        const base = baseRef.current ?? document.createElement("canvas");
        baseRef.current = base;
        base.width = width;
        base.height = height;
        const ctx = base.getContext("2d")!;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(image, 0, 0, width, height);
        drawStrokes(ctx, strokes, width, height);
        present(strokeRef.current ?? undefined);
        // present only reads refs and the size.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [image, strokes, width, height]);

    const toImage = (e: PointerEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        return [
            (e.clientX - rect.left) / rect.width,
            (e.clientY - rect.top) / rect.height,
        ] as [number, number];
    };

    const moveCursor = (e: PointerEvent<HTMLCanvasElement>) => {
        const cursor = cursorRef.current;
        const parent = e.currentTarget.parentElement;
        if (!cursor || !parent) return;
        const rect = parent.getBoundingClientRect();
        cursor.style.transform = `translate(${e.clientX - rect.left}px, ${
            e.clientY - rect.top
        }px) translate(-50%, -50%)`;
        cursor.style.opacity = "1";
    };

    const hideCursor = () => {
        if (cursorRef.current) cursorRef.current.style.opacity = "0";
    };

    const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
        if (e.button !== 0) return;
        // Keep the viewport from panning and the frame from opening.
        e.stopPropagation();
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        strokeRef.current = {
            id: crypto.randomUUID(),
            tool,
            color,
            size,
            points: [toImage(e)],
        };
        present(strokeRef.current);
    };

    const onPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
        moveCursor(e);
        const stroke = strokeRef.current;
        if (!stroke) return;
        e.stopPropagation();
        if (tool === "line") stroke.points = [stroke.points[0], toImage(e)];
        else stroke.points.push(toImage(e));
        present(stroke);
    };

    const finishStroke = (e: PointerEvent<HTMLCanvasElement>) => {
        const stroke = strokeRef.current;
        if (!stroke) return;
        e.stopPropagation();
        strokeRef.current = null;
        onStroke(stroke);
    };

    return (
        <>
            <canvas
                ref={canvasRef}
                width={width}
                height={height}
                role="img"
                aria-label={alt}
                className="absolute inset-0 size-full cursor-none touch-none"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                onPointerLeave={hideCursor}
            />
            <div
                ref={cursorRef}
                aria-hidden
                className="pointer-events-none absolute top-0 left-0 aspect-square rounded-full border border-white opacity-0 shadow-[0_0_0_1px_rgba(0,0,0,0.6)]"
                style={{
                    width: `${size * 100}%`,
                    backgroundColor: tool === "eraser" ? undefined : `${color}55`,
                }}
            />
        </>
    );
}
