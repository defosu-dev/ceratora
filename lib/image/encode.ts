// lib/image/encode.ts

import UPNG from "upng-js";
import type { EncodedImage, EncodeOptions, ImageFormat } from "./types";

const MIN_QUALITY = 10;
const MAX_QUALITY: Record<ImageFormat, number> = {
    webp: 95,
    jpeg: 98,
    png: 100,
};
/** Palette sizes tried for a PNG that has to be smaller than lossless. */
const PALETTES = [256, 128, 64, 32, 16];

type Encoded = Pick<EncodedImage, "blob" | "quality">;

async function toBlob(
    canvas: OffscreenCanvas,
    format: ImageFormat,
    quality?: number,
): Promise<Blob> {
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
    const { data } = canvas
        .getContext("2d")!
        .getImageData(0, 0, width, height);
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
): Promise<Encoded> {
    if (format === "png") {
        const blob =
            quality >= 100
                ? await toBlob(canvas, "png")
                : toPalettePng(canvas, getPaletteSize(quality));
        return { blob, quality };
    }
    const used = Math.min(quality, MAX_QUALITY[format]);
    return { blob: await toBlob(canvas, format, used / 100), quality: used };
}

/**
 * The highest quality whose size fits, by halving the range. `encode` is
 * called at most eight times. Returns the smallest file if nothing fits.
 */
export async function searchQuality<T extends { blob: { size: number } }>(
    encode: (quality: number) => Promise<T>,
    maxBytes: number,
    max: number,
    min = MIN_QUALITY,
): Promise<{ best: T; fits: boolean }> {
    const top = await encode(max);
    if (top.blob.size <= maxBytes) return { best: top, fits: true };
    let low = min;
    let high = max;
    let best: T | null = null;
    while (high - low > 1) {
        const middle = Math.round((low + high) / 2);
        const result = await encode(middle);
        if (result.blob.size <= maxBytes) {
            best = result;
            low = middle;
        } else {
            high = middle;
        }
    }
    if (best) return { best, fits: true };
    const smallest = await encode(min);
    return { best: smallest, fits: smallest.blob.size <= maxBytes };
}

async function fitPng(canvas: OffscreenCanvas, maxBytes: number) {
    const lossless = await encodeAt(canvas, "png", 100);
    let best = lossless;
    for (const colors of PALETTES) {
        if (best.blob.size <= maxBytes) break;
        const blob = toPalettePng(canvas, colors);
        if (blob.size < best.blob.size) {
            best = { blob, quality: Math.round((colors / 256) * 99) };
        }
    }
    return { best, fits: best.blob.size <= maxBytes };
}

export async function encodeCanvas(
    canvas: OffscreenCanvas,
    { format, quality, maxBytes }: EncodeOptions,
    onTry?: (quality: number) => void,
): Promise<EncodedImage> {
    const { width, height } = canvas;
    const attempt = (value: number) => {
        onTry?.(value);
        return encodeAt(canvas, format, value);
    };
    if (maxBytes === null) {
        const encoded = await attempt(quality);
        return { ...encoded, width, height, format, missedTarget: false };
    }
    const { best, fits } =
        format === "png"
            ? await fitPng(canvas, maxBytes)
            : await searchQuality(attempt, maxBytes, MAX_QUALITY[format]);
    return { ...best, width, height, format, missedTarget: !fits };
}
