// lib/image/heic.worker.ts

import createHeif, { type HeifImage } from "libheif-js/libheif-wasm/libheif.js";
import { getAssetUrl } from "./asset";

export type HeicResponse = { blob: Blob } | { error: string };

let loading: Promise<ReturnType<typeof createHeif>> | null = null;

async function load() {
    const url = getAssetUrl(new URL("libheif-js/libheif-wasm/libheif.wasm", import.meta.url));
    const response = await fetch(url);
    if (!response.ok) throw new Error(`libheif: ${response.status}`);
    return createHeif({ wasmBinary: await response.arrayBuffer() });
}

/** iPhones take photos in the wider Display P3 colours. */
function getColorSpace(bytes: Uint8Array): PredefinedColorSpace {
    // The profile is near the start, in the description of the photo.
    const head = new TextDecoder("latin1").decode(bytes.subarray(0, 64 * 1024));
    const name = head.replaceAll("\0", "");
    const nclx = head.indexOf("colrnclx");
    return name.includes("Display P3") || (nclx >= 0 && head.charCodeAt(nclx + 9) === 12) ? "display-p3" : "srgb";
}

async function decode(blob: Blob): Promise<Blob> {
    loading ??= load();
    loading.catch(() => (loading = null));
    const heif = await loading;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const images: HeifImage[] = new heif.HeifDecoder().decode(bytes);
    try {
        // Bursts and live photos hold several; one is marked as the main one.
        const image = images.find((item) => item.is_primary()) ?? images[0];
        if (!image) throw new Error("No photo inside");
        const width = image.get_width();
        const height = image.get_height();
        const pixels = new ImageData(width, height, { colorSpace: getColorSpace(bytes) });
        await new Promise<void>((resolve, reject) =>
            image.display(pixels, (result) => (result ? resolve() : reject(new Error("The photo can't be decoded")))),
        );
        const canvas = new OffscreenCanvas(width, height);
        canvas.getContext("2d")!.putImageData(pixels, 0, 0);
        return await canvas.convertToBlob({ type: "image/png" });
    } finally {
        images.forEach((image) => image.free());
    }
}

self.onmessage = async ({ data }: MessageEvent<Blob>) => {
    let response: HeicResponse;
    try {
        response = { blob: await decode(data) };
    } catch (error) {
        response = { error: error instanceof Error ? error.message : String(error) };
    }
    self.postMessage(response);
};
