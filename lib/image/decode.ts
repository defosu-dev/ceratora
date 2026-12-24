// lib/image/decode.ts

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
    return isSvg(blob) ? rasterizeSvg(blob) : blob;
}
