// lib/image/webp.ts
//
// Safari shows WebP but can't write it, so there libwebp compiled to
// WebAssembly does. Other browsers use their own encoder, which is faster.

import type { WebPModule } from "@jsquash/webp/codec/enc/webp_enc.js";
import { getAssetUrl } from "./asset";

let loading: Promise<WebPModule> | null = null;

function load() {
    loading ??= import("@jsquash/webp/codec/enc/webp_enc_simd.js").then(({ default: create }) => {
        const url = getAssetUrl(new URL("@jsquash/webp/codec/enc/webp_enc_simd.wasm", import.meta.url));
        return create({ noInitialRun: true, locateFile: () => url });
    });
    loading.catch(() => (loading = null));
    return loading;
}

/** `quality` is 0 to 1, as for a canvas. */
export async function toWebp(canvas: OffscreenCanvas, quality: number): Promise<Blob> {
    const blob = await canvas.convertToBlob({ type: "image/webp", quality });
    if (blob.type === "image/webp") return blob;

    const encoder = await load();
    const { data, width, height } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
    const bytes = encoder.encode(data, width, height, {
        quality: quality * 100,
        target_size: 0,
        target_PSNR: 0,
        method: 4,
        sns_strength: 50,
        filter_strength: 60,
        filter_sharpness: 0,
        filter_type: 1,
        partitions: 0,
        segments: 4,
        pass: 1,
        show_compressed: 0,
        preprocessing: 0,
        autofilter: 0,
        partition_limit: 0,
        alpha_compression: 1,
        alpha_filtering: 1,
        alpha_quality: 100,
        lossless: 0,
        exact: 0,
        image_hint: 0,
        emulate_jpeg_size: 0,
        thread_level: 0,
        low_memory: 0,
        near_lossless: 100,
        use_delta_palette: 0,
        use_sharp_yuv: 0,
    });
    if (!bytes) throw new Error("The image can't be saved as WebP");
    return new Blob([new Uint8Array(bytes)], { type: "image/webp" });
}
