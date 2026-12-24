// lib/image/render.ts
//
// Turns a source image and its edits into the final pixels. The worker runs it
// at full size; the page runs it on a smaller copy for the live preview.

import { CropUtils, fitWithin } from "./geometry";
import { drawStrokes } from "./paint";
import { releaseCanvas, resample, type Size } from "./resize";
import type { RenderOptions } from "./types";

type Drawable = ImageBitmap | OffscreenCanvas;

/** One pass of a box blur over one channel, along rows or columns. */
function boxPass(
    from: Uint8ClampedArray,
    to: Uint8ClampedArray,
    size: Size,
    radius: number,
    horizontal: boolean,
) {
    const lines = horizontal ? size.height : size.width;
    const length = horizontal ? size.width : size.height;
    const step = horizontal ? 1 : size.width;
    const lineStep = horizontal ? size.width : 1;
    const span = radius * 2 + 1;
    for (let line = 0; line < lines; line++) {
        const start = line * lineStep;
        const last = start + (length - 1) * step;
        let sum = from[start] * (radius + 1);
        for (let i = 0; i < radius; i++) {
            sum += from[Math.min(start + i * step, last)];
        }
        for (let i = 0; i < length; i++) {
            sum += from[Math.min(start + (i + radius) * step, last)];
            to[start + i * step] = sum / span;
            sum -= from[Math.max(start + (i - radius) * step, start)];
        }
    }
}

/** Approximately a Gaussian blur of a single channel. */
export function blurChannel(
    channel: Uint8ClampedArray,
    size: Size,
    radius: number,
): Uint8ClampedArray {
    let a = channel;
    let b = new Uint8ClampedArray(channel.length);
    for (let pass = 0; pass < 2; pass++) {
        const c = new Uint8ClampedArray(channel.length);
        boxPass(a, b, size, radius, true);
        boxPass(b, c, size, radius, false);
        a = c;
        b = new Uint8ClampedArray(channel.length);
    }
    return a;
}

/** Fades the cut-out's edge inwards, so no old background shows through. */
function softenEdge(ctx: OffscreenCanvasRenderingContext2D, radius: number) {
    const { width, height } = ctx.canvas;
    const pixels = ctx.getImageData(0, 0, width, height);
    const { data } = pixels;
    const alpha = new Uint8ClampedArray(width * height);
    for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
    const blurred = blurChannel(alpha, { width, height }, radius);
    for (let i = 0; i < alpha.length; i++) {
        // 0.5 → 0 and 1 → 1: the fade ends where the old edge was.
        const soft = Math.max(0, blurred[i] * 2 - 255);
        data[i * 4 + 3] = Math.min(alpha[i], soft);
    }
    ctx.putImageData(pixels, 0, 0);
}

/** The image blurred beyond recognition, as a backdrop for the cut-out. */
function drawBlurred(ctx: OffscreenCanvasRenderingContext2D, image: Drawable) {
    const small = fitWithin(image, 160, 160);
    const canvas = resample(
        image,
        { x: 0, y: 0, width: image.width, height: image.height },
        small,
    );
    const smallCtx = canvas.getContext("2d")!;
    const pixels = smallCtx.getImageData(0, 0, small.width, small.height);
    for (let channel = 0; channel < 4; channel++) {
        const values = new Uint8ClampedArray(small.width * small.height);
        for (let i = 0; i < values.length; i++) {
            values[i] = pixels.data[i * 4 + channel];
        }
        const blurred = blurChannel(values, small, 6);
        for (let i = 0; i < values.length; i++) {
            pixels.data[i * 4 + channel] = blurred[i];
        }
    }
    smallCtx.putImageData(pixels, 0, 0);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(canvas, 0, 0, image.width, image.height);
}

/**
 * The whole image with background and strokes applied, before cropping.
 * `scale` is the size of `photo` relative to the original.
 */
export function compose(
    photo: Drawable,
    cutout: Drawable | null,
    options: RenderOptions,
    scale = 1,
): Drawable {
    const { strokes, background } = options;
    const hasCutout = background.removed && cutout !== null;
    if (!hasCutout && strokes.length === 0) return photo;

    const { width, height } = photo;
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(hasCutout ? cutout : photo, 0, 0, width, height);
    if (hasCutout) {
        const radius = Math.round(background.softness * scale);
        if (radius > 0) softenEdge(ctx, radius);
        ctx.globalCompositeOperation = "destination-over";
        if (background.fill.kind === "color") {
            ctx.fillStyle = background.fill.color;
            ctx.fillRect(0, 0, width, height);
        } else if (background.fill.kind === "blur") {
            drawBlurred(ctx, photo);
        }
        ctx.globalCompositeOperation = "source-over";
    }
    drawStrokes(ctx, strokes, width, height);
    return canvas;
}

function clipCorners(
    ctx: OffscreenCanvasRenderingContext2D,
    size: Size,
    radius: number,
) {
    ctx.beginPath();
    ctx.roundRect(
        0,
        0,
        size.width,
        size.height,
        Math.min(radius, size.width / 2, size.height / 2),
    );
    ctx.clip();
}

/** Output size for a source of the given size. */
export function getOutputSize(source: Size, options: RenderOptions): Size {
    return fitWithin(
        CropUtils.getArea(source.width, source.height, options.crop),
        options.maxWidth,
        options.maxHeight,
    );
}

/**
 * Crops, resizes and rounds a composed image. `scale` is its size relative to
 * the original, so that a preview keeps the proportions of the real result.
 */
export function finish(
    composed: Drawable,
    options: RenderOptions,
    scale = 1,
): OffscreenCanvas {
    const original = {
        width: Math.round(composed.width / scale),
        height: Math.round(composed.height / scale),
    };
    const target = getOutputSize(original, options);
    const area = CropUtils.getArea(
        composed.width,
        composed.height,
        options.crop,
    );
    // A preview never needs more pixels than its copy of the image has.
    const shrink = Math.min(1, area.width / target.width);
    const size = {
        width: Math.max(1, Math.round(target.width * shrink)),
        height: Math.max(1, Math.round(target.height * shrink)),
    };

    const pixels = resample(composed, area, size);
    if (options.cornerRadius <= 0 && !options.matte) return pixels;

    const canvas = new OffscreenCanvas(size.width, size.height);
    const ctx = canvas.getContext("2d")!;
    if (options.matte) {
        ctx.fillStyle = options.matte;
        ctx.fillRect(0, 0, size.width, size.height);
    }
    if (options.cornerRadius > 0) {
        clipCorners(ctx, size, options.cornerRadius * shrink);
    }
    ctx.drawImage(pixels, 0, 0);
    releaseCanvas(pixels);
    return canvas;
}
