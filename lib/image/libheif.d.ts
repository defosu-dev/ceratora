// The part of libheif-js that heic.worker.ts uses.
declare module "libheif-js/libheif-wasm/libheif.js" {
    export interface HeifImage {
        get_width(): number;
        get_height(): number;
        is_primary(): boolean;
        /** Calls back with null if decoding fails. */
        display(target: ImageData, done: (result: ImageData | null) => void): void;
        free(): void;
    }
    export default function createHeif(options: { wasmBinary: ArrayBuffer }): {
        HeifDecoder: new () => { decode(bytes: Uint8Array): HeifImage[] };
    };
}
