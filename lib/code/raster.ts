// lib/code/raster.ts
//
// Draws an SVG or image at an exact size, and packs icons.

import { getSvgBlob, getSvgSize, setSvgSize } from "./svg";

/** An SVG as text, or any image file. */
export type Artwork = { svg: string } | { file: Blob };

export interface DrawOptions {
    width: number;
    height: number;
    /** Space on each side as a part of the smaller side, 0–0.5. */
    padding: number;
    /** Null for transparent. */
    background: string | null;
    /** Paints the whole drawing in one colour. */
    tint: string | null;
}

async function loadImage(blob: Blob): Promise<HTMLImageElement> {
    const url = URL.createObjectURL(blob);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        return image;
    } finally {
        URL.revokeObjectURL(url);
    }
}

async function getDrawable(artwork: Artwork, width: number, height: number) {
    if ("file" in artwork) return loadImage(artwork.file);
    const size = getSvgSize(artwork.svg);
    if (!size) throw new Error("Not an SVG");
    const scale = Math.min(width / size.width, height / size.height);
    // Drawn at the final size, so edges stay sharp.
    return loadImage(getSvgBlob(setSvgSize(artwork.svg, size.width * scale, size.height * scale)));
}

export async function drawArtwork(artwork: Artwork, options: DrawOptions): Promise<OffscreenCanvas> {
    const { width, height, padding, background, tint } = options;
    const gap = Math.min(width, height) * padding;
    const innerWidth = Math.max(1, width - gap * 2);
    const innerHeight = Math.max(1, height - gap * 2);
    const image = await getDrawable(artwork, innerWidth, innerHeight);
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    const scale = Math.min(innerWidth / image.naturalWidth, innerHeight / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
    if (tint) {
        context.globalCompositeOperation = "source-in";
        context.fillStyle = tint;
        context.fillRect(0, 0, width, height);
    }
    if (background) {
        context.globalCompositeOperation = "destination-over";
        context.fillStyle = background;
        context.fillRect(0, 0, width, height);
    }
    return canvas;
}

/** An .ico with PNG images inside; all systems since Windows Vista read it. */
export function buildIco(images: { size: number; png: Uint8Array }[]): Uint8Array<ArrayBuffer> {
    const headerSize = 6 + images.length * 16;
    const total = images.reduce((sum, { png }) => sum + png.length, headerSize);
    const bytes = new Uint8Array(total);
    const view = new DataView(bytes.buffer);
    view.setUint16(2, 1, true);
    view.setUint16(4, images.length, true);
    let offset = headerSize;
    images.forEach(({ size, png }, i) => {
        const entry = 6 + i * 16;
        // 0 stands for 256.
        bytes[entry] = size % 256;
        bytes[entry + 1] = size % 256;
        view.setUint16(entry + 4, 1, true);
        view.setUint16(entry + 6, 32, true);
        view.setUint32(entry + 8, png.length, true);
        view.setUint32(entry + 12, offset, true);
        bytes.set(png, offset);
        offset += png.length;
    });
    return bytes;
}

export async function drawIco(artwork: Artwork, sizes: number[], options: Omit<DrawOptions, "width" | "height">) {
    const images = await Promise.all(
        sizes.map(async (size) => {
            const canvas = await drawArtwork(artwork, { ...options, width: size, height: size });
            const blob = await canvas.convertToBlob();
            return { size, png: new Uint8Array(await blob.arrayBuffer()) };
        }),
    );
    return new Blob([buildIco(images)], { type: "image/x-icon" });
}
