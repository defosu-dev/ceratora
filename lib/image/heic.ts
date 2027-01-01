// lib/image/heic.ts
//
// Photos from an iPhone. Safari opens them itself; for other browsers a
// worker with libheif turns them into PNG without a further loss.

import type { HeicResponse } from "./heic.worker";

const BRANDS = ["heic", "heix", "heim", "heis", "hevc", "hevx", "mif1", "msf1"];

/** Goes by the content: phones also send HEIC photos named .jpg. */
export async function isHeic(blob: Blob): Promise<boolean> {
    const head = String.fromCharCode(...new Uint8Array(await blob.slice(0, 64).arrayBuffer()));
    return head.slice(4, 8) === "ftyp" && BRANDS.includes(head.slice(8, 12)) && !head.includes("avif");
}

const canOpen = (blob: Blob) =>
    createImageBitmap(blob).then(
        (bitmap) => {
            bitmap.close();
            return true;
        },
        () => false,
    );

const IDLE_MS = 10_000;
let worker: Worker | null = null;
let idleTimer: ReturnType<typeof setTimeout> | undefined;
/** One photo at a time: a decoded one takes up to 200 MB. */
let queue: Promise<unknown> = Promise.resolve();

function stop() {
    worker?.terminate();
    worker = null;
}

function decode(blob: Blob): Promise<Blob> {
    clearTimeout(idleTimer);
    worker ??= new Worker(new URL("./heic.worker.ts", import.meta.url), { type: "module" });
    const current = worker;
    return new Promise<Blob>((resolve, reject) => {
        current.onmessage = ({ data }: MessageEvent<HeicResponse>) =>
            "blob" in data ? resolve(data.blob) : reject(new Error(data.error));
        current.onerror = (event) => {
            event.preventDefault();
            stop();
            reject(new Error(event.message || "The worker stopped"));
        };
        current.postMessage(blob);
    }).finally(() => {
        // Its memory is only given back with the worker.
        idleTimer = setTimeout(stop, IDLE_MS);
    });
}

/** The photo in a form that every browser opens. */
export async function openHeic(blob: Blob): Promise<Blob> {
    if (await canOpen(blob)) return blob;
    const result = queue.then(() => decode(blob));
    queue = result.catch(() => {});
    return result;
}
