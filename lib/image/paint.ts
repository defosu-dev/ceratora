// lib/image/paint.ts

import { drawText } from "./text";
import type { PaintStroke } from "./types";

type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Draws one stroke or text onto a canvas of the image (any resolution). */
export function drawStroke(
    ctx: Context2D,
    stroke: PaintStroke,
    width: number,
    height: number,
) {
    const [first, ...rest] = stroke.points;
    if (!first || stroke.hidden) return;
    if (stroke.tool === "text") return drawText(ctx, stroke, width, height);
    const erase = stroke.tool === "eraser";
    ctx.save();
    ctx.globalCompositeOperation = erase ? "destination-out" : "source-over";
    ctx.strokeStyle = erase ? "#000" : stroke.color;
    ctx.lineWidth = Math.max(stroke.size * width, 0.5);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(first[0] * width, first[1] * height);
    // A single click still leaves a round dot.
    if (rest.length === 0) {
        ctx.lineTo(first[0] * width + 0.01, first[1] * height);
    }
    for (const [x, y] of rest) ctx.lineTo(x * width, y * height);
    ctx.stroke();
    ctx.restore();
}

export function drawStrokes(
    ctx: Context2D,
    strokes: PaintStroke[],
    width: number,
    height: number,
) {
    for (const stroke of strokes) drawStroke(ctx, stroke, width, height);
}
