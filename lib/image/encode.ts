// lib/image/encode.ts

import UPNG from "upng-js";
import { toAvif } from "./avif";
import { squeezePng } from "./squeeze";
import { toWebp } from "./webp";
import type { EncodedImage, EncodeOptions, ImageFormat } from "./types";

const MIN_QUALITY = 10;
const MAX_QUALITY: Record<ImageFormat, number> = {
    webp: 95,
    avif: 90,
    jpeg: 98,
    png: 100,
};
/** Palette sizes tried for a PNG that has to be smaller than lossless. */
const PALETTES = [256, 128, 64, 32, 16];

type Encoded = Pick<EncodedImage, "blob" | "quality">;

const getPixels = (canvas: OffscreenCanvas) =>
    canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);

async function toBlob(
    canvas: OffscreenCanvas,
    format: ImageFormat,
    quality?: number,
): Promise<Blob> {
    if (format === "avif") return toAvif(getPixels(canvas), Math.round((quality ?? 1) * 100));
    if (format === "webp") return toWebp(canvas, quality ?? 1);
    const type = `image/${format}`;
    const blob = await canvas.convertToBlob({ type, quality });
    // A browser that can't write a format silently returns PNG instead.
    if (blob.type !== type) {
        throw new Error(`This browser can't save ${format.toUpperCase()}`);
    }
    return blob;
}

function toPalettePng(canvas: OffscreenCanvas, colors: number): Blob {
    const { width, height } = canvas;
    const { data } = getPixels(canvas);
    return new Blob([UPNG.encode([data.buffer], width, height, colors)], {
        type: "image/png",
    });
}

/** Colours for a PNG at a quality below 100. */
export const getPaletteSize = (quality: number) =>
    Math.max(8, Math.round((quality / 100) * 256));

async function encodeAt(
    canvas: OffscreenCanvas,
    format: ImageFormat,
    quality: number,
    squeeze: boolean,
): Promise<Encoded> {
    if (format === "png") {
        const blob =
            quality >= 100
                ? await toBlob(canvas, "png")
                : toPalettePng(canvas, getPaletteSize(quality));
        return { blob: squeeze ? await squeezePng(blob) : blob, quality };
    }
    const used = Math.min(quality, MAX_QUALITY[format]);
    return { blob: await toBlob(canvas, format, used / 100), quality: used };
}

/** How much log(size) changes with a step of quality, before it is known. */
const USUAL_SLOPE = 0.06;
const MAX_TRIES = 8;
/** A file this close to the limit is good enough to stop. */
const CLOSE_ENOUGH = 0.97;

/**
 * The highest quality whose size fits. The logarithm of the size is nearly a
 * straight line, so each try aims at the limit along it: usually 3 or 4 tries
 * instead of the 8 that halving takes. Returns the smallest file if nothing
 * fits. `top` is the result at `max`, when it is already known.
 */
export async function searchQuality<T extends { blob: { size: number } }>(
    encode: (quality: number) => Promise<T>,
    maxBytes: number,
    max: number,
    min = MIN_QUALITY,
    top?: T,
): Promise<{ best: T; fits: boolean }> {
    top ??= await encode(max);
    if (top.blob.size <= maxBytes) return { best: top, fits: true };
    const target = Math.log(maxBytes * 0.99);
    let low: { quality: number; log: number; result: T } | null = null;
    let high = { quality: max, log: Math.log(top.blob.size), result: top };
    let slope = USUAL_SLOPE;
    for (let tries = 1; tries < MAX_TRIES; tries++) {
        const floor = low ? low.quality + 1 : min;
        if (floor >= high.quality) break;
        const guess = low
            ? low.quality + ((target - low.log) / (high.log - low.log)) * (high.quality - low.quality)
            : high.quality - (high.log - target) / slope;
        const quality = Math.min(high.quality - 1, Math.max(floor, Math.round(guess) || floor));
        const result = await encode(quality);
        const point = { quality, log: Math.log(result.blob.size), result };
        if (result.blob.size <= maxBytes) {
            low = point;
            if (result.blob.size >= maxBytes * CLOSE_ENOUGH) break;
        } else {
            if (!low) slope = Math.max(0.01, (high.log - point.log) / (high.quality - quality));
            high = point;
        }
    }
    if (low) return { best: low.result, fits: true };
    const best = high.quality === min ? high.result : await encode(min);
    return { best, fits: best.blob.size <= maxBytes };
}

/** Packing tighter can't save a PNG this many times over the limit. */
const HOPELESS = 3;

async function fitPng(canvas: OffscreenCanvas, maxBytes: number, squeeze: boolean) {
    const pack = async (blob: Blob) => (squeeze && blob.size <= maxBytes * HOPELESS ? squeezePng(blob) : blob);
    const lossless = await toBlob(canvas, "png");
    let best: Encoded = { blob: await pack(lossless), quality: 100 };
    for (const colors of PALETTES) {
        if (best.blob.size <= maxBytes) break;
        const blob = await pack(toPalettePng(canvas, colors));
        if (blob.size < best.blob.size) {
            best = { blob, quality: Math.round((colors / 256) * 99) };
        }
    }
    // Too big anyway, but still worth packing.
    if (squeeze && best.blob.size > maxBytes) return { ...best, blob: await squeezePng(best.blob) };
    return best;
}

/**
 * Quality isn't lowered further than this to stay under the original's size:
 * a loss nobody asked for must not be visible.
 */
const MIN_HIDDEN_QUALITY: Record<ImageFormat, number> = { webp: 80, avif: 60, jpeg: 80, png: 100 };

/** The file the picture came from, when it is a picture file itself. */
export interface Original {
    size: number;
    /** Its own bytes, when they already are what was asked for. */
    blob: Blob | null;
}

export async function encodeCanvas(
    canvas: OffscreenCanvas,
    { format, quality, maxBytes, squeeze }: EncodeOptions,
    original: Original | null = null,
    onTry?: (quality: number) => void,
): Promise<EncodedImage> {
    const { width, height } = canvas;
    const attempt = (value: number) => {
        onTry?.(value);
        return encodeAt(canvas, format, value, squeeze);
    };
    const finish = (encoded: Encoded, adjusted: EncodedImage["adjusted"] = null): EncodedImage => ({
        ...encoded,
        width,
        height,
        format,
        adjusted,
        missedTarget: maxBytes !== null && encoded.blob.size > maxBytes,
    });
    const own = original?.blob ? { blob: original.blob, quality: 100 } : null;
    // Saving it again could only lose quality.
    if (own && maxBytes !== null && own.blob.size <= maxBytes) return finish(own, "kept");

    const result =
        maxBytes === null
            ? await attempt(quality)
            : format === "png"
              ? await fitPng(canvas, maxBytes, squeeze)
              : (await searchQuality(attempt, maxBytes, MAX_QUALITY[format])).best;
    if (!original || result.blob.size <= original.size) return finish(result);
    if (own) return finish(own, "kept");
    const lowest = MIN_HIDDEN_QUALITY[format];
    if (format === "png" || result.quality <= lowest) return finish(result);
    const { best, fits } = await searchQuality(attempt, original.size, result.quality, lowest, result);
    return fits ? finish(best, "lowered") : finish(result);
}
