// lib/image/squeeze.ts
//
// Packs a PNG tighter without changing a pixel: Oxipng, written in Rust and
// compiled to WebAssembly. It is loaded only when it is turned on.

import { getAssetUrl } from "./asset";

/** Higher levels took 3 to 6 times longer in tests for 1% less. */
const LEVEL = 1;

let loading: Promise<typeof import("@jsquash/oxipng/codec/pkg/squoosh_oxipng.js")> | null = null;

function load() {
    loading ??= import("@jsquash/oxipng/codec/pkg/squoosh_oxipng.js").then(async (oxipng) => {
        await oxipng.default(getAssetUrl(new URL("@jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm", import.meta.url)));
        return oxipng;
    });
    loading.catch(() => (loading = null));
    return loading;
}

export async function squeezePng(png: Blob): Promise<Blob> {
    const { optimise } = await load();
    const bytes = optimise(new Uint8Array(await png.arrayBuffer()), LEVEL, false, false);
    return bytes.length < png.size ? new Blob([new Uint8Array(bytes)], { type: "image/png" }) : png;
}
