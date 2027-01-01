// lib/image/avif.ts
//
// Browsers can show AVIF but can't write it, so a WebAssembly encoder does.
// It is loaded only when someone saves AVIF.

import type { AVIFModule } from "@jsquash/avif/codec/enc/avif_enc.js";
import { getAssetUrl } from "./asset";

/** 8 of 10: as small as slower settings in tests, several times faster. */
const SPEED = 8;

let loading: Promise<AVIFModule> | null = null;

function load() {
    loading ??= import("@jsquash/avif/codec/enc/avif_enc.js").then(({ default: create }) => {
        const url = getAssetUrl(new URL("@jsquash/avif/codec/enc/avif_enc.wasm", import.meta.url));
        return create({ noInitialRun: true, locateFile: () => url });
    });
    // After a lost connection the next image tries again.
    loading.catch(() => (loading = null));
    return loading;
}

export async function toAvif(image: ImageData, quality: number): Promise<Blob> {
    const encoder = await load();
    const bytes = encoder.encode(new Uint8Array(image.data.buffer), image.width, image.height, {
        quality,
        qualityAlpha: -1,
        denoiseLevel: 0,
        tileRowsLog2: 0,
        tileColsLog2: 0,
        speed: SPEED,
        subsample: 1,
        chromaDeltaQ: false,
        sharpness: 0,
        enableSharpYUV: false,
        tune: 0,
        bitDepth: 8,
    });
    if (!bytes) throw new Error("The image can't be saved as AVIF");
    return new Blob([new Uint8Array(bytes)], { type: "image/avif" });
}
