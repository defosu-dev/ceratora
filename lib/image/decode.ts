// lib/image/decode.ts

import { isHeic, openHeic } from "./heic";

/** Longest side SVG images are drawn at when they are small or unsized. */
const SVG_MIN_SIDE = 1024;

export const isSvg = (blob: Blob) => blob.type === "image/svg+xml";

function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("The image can't be decoded"));
        image.src = url;
    });
}

/** Pixel size an SVG is drawn at: its own size, but never tiny. */
export function getSvgRasterSize(width: number, height: number) {
    const w = width || 300;
    const h = height || 150;
    const scale = Math.max(1, SVG_MIN_SIDE / Math.max(w, h));
    return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

/** Browsers can't decode SVG with createImageBitmap, so draw it first. */
async function rasterizeSvg(blob: Blob): Promise<Blob> {
    const url = URL.createObjectURL(blob);
    try {
        const image = await loadImage(url);
        const { width, height } = getSvgRasterSize(
            image.naturalWidth,
            image.naturalHeight,
        );
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d")!.drawImage(image, 0, 0, width, height);
        return await new Promise((resolve, reject) =>
            canvas.toBlob(
                (png) =>
                    png ? resolve(png) : reject(new Error("SVG is empty")),
                "image/png",
            ),
        );
    } finally {
        URL.revokeObjectURL(url);
    }
}

/** A blob that createImageBitmap can decode. Main thread only. */
export async function toBitmapSource(blob: Blob): Promise<Blob> {
    if (isSvg(blob)) return rasterizeSvg(blob);
    return (await isHeic(blob)) ? openHeic(blob) : blob;
}

const sources = new WeakMap<Blob, Promise<Blob>>();

/** Like toBitmapSource, but converts each file only once. */
export function getBitmapSource(file: Blob): Promise<Blob> {
    let source = sources.get(file);
    if (!source) {
        source = toBitmapSource(file);
        sources.set(file, source);
        source.catch(() => sources.delete(file));
    }
    return source;
}

const THUMB_SIDE = 240;

/** Size and a small picture for the file card. Throws if unreadable. */
export async function inspectImage(file: File) {
    const bitmap = await createImageBitmap(await getBitmapSource(file));
    const { width, height } = bitmap;
    const scale = Math.min(1, THUMB_SIDE / Math.min(width, height));
    const canvas = new OffscreenCanvas(
        Math.max(1, Math.round(width * scale)),
        Math.max(1, Math.round(height * scale)),
    );
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return { width, height, thumb: await canvas.convertToBlob() };
}
