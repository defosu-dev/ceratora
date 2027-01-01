// lib/image/text.ts
//
// Text on an image. The fonts are the device's own: a worker can use them
// without loading anything, so the saved file looks just like the preview.

import type { PaintStroke, TextFont, TextStyle } from "./types";

type Context2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export const TEXT_FONTS: Record<TextFont, string> = {
    sans: 'system-ui, "Segoe UI", Roboto, sans-serif',
    serif: 'Georgia, "Times New Roman", serif',
    mono: 'ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace',
};

export const LINE_HEIGHT = 1.25;
/** Around the text on a plate, in font sizes. */
export const PLATE = { x: 0.35, y: 0.15, radius: 0.2 };

export const TEXT_SIZE = { min: 0.01, max: 0.4, step: 0.002 };

const getFont = (text: TextStyle, size: number) =>
    `${text.bold ? 700 : 400} ${size}px ${TEXT_FONTS[text.font]}`;

/** Black or white, whichever reads better on a #rrggbb colour. */
export function getInk(color: string): string {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) || 0);
    return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#0f1011" : "#ffffff";
}

let measuring: OffscreenCanvasRenderingContext2D | null = null;

/** Width and height of the text as fractions of an image this size. */
export function getTextSize(stroke: PaintStroke, width: number, height: number) {
    if (!stroke.text) return { width: 0, height: 0 };
    measuring ??= new OffscreenCanvas(1, 1).getContext("2d")!;
    // Large, so that rounding doesn't matter.
    measuring.font = getFont(stroke.text, 100);
    const lines = stroke.text.value.split("\n");
    const longest = Math.max(...lines.map((line) => measuring!.measureText(line).width)) / 100;
    return {
        width: longest * stroke.size,
        height: (lines.length * LINE_HEIGHT * stroke.size * width) / height,
    };
}

/** The first point is the top left corner of the text, without a plate. */
export function drawText(ctx: Context2D, stroke: PaintStroke, width: number, height: number) {
    const { text, color } = stroke;
    if (!text?.value.trim()) return;
    const [x, y] = [stroke.points[0][0] * width, stroke.points[0][1] * height];
    const size = Math.max(1, stroke.size * width);
    const box = getTextSize(stroke, width, height);
    const boxWidth = box.width * width;

    ctx.save();
    ctx.font = getFont(text, size);
    ctx.textAlign = text.align;
    ctx.lineJoin = "round";
    if (text.look === "plate") {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(
            x - PLATE.x * size,
            y - PLATE.y * size,
            boxWidth + PLATE.x * size * 2,
            box.height * height + PLATE.y * size * 2,
            PLATE.radius * size,
        );
        ctx.fill();
    }
    const { fontBoundingBoxAscent: ascent = size * 0.9, fontBoundingBoxDescent: descent = size * 0.25 } =
        ctx.measureText("x");
    const lineHeight = size * LINE_HEIGHT;
    const left = x + { left: 0, center: 0.5, right: 1 }[text.align] * boxWidth;
    text.value.split("\n").forEach((line, i) => {
        // Where a web page puts the line, so that typing doesn't shift it.
        const baseline = y + i * lineHeight + (lineHeight - ascent - descent) / 2 + ascent;
        if (text.look === "outline") {
            ctx.strokeStyle = getInk(color);
            ctx.lineWidth = size * 0.16;
            ctx.strokeText(line, left, baseline);
        }
        ctx.fillStyle = text.look === "plate" ? getInk(color) : color;
        ctx.fillText(line, left, baseline);
    });
    ctx.restore();
}
