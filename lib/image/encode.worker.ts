// lib/image/encode.worker.ts

import { encodeCanvas } from "./encode";
import { compose, finish } from "./render";
import { releaseCanvas } from "./resize";
import type { WorkerRequest, WorkerResponse } from "./types";

const post = (message: WorkerResponse) => self.postMessage(message);

/** The last image, so that trying another quality doesn't redo the rest. */
let rendered: { key: string; canvas: OffscreenCanvas } | null = null;

async function render(request: WorkerRequest): Promise<OffscreenCanvas> {
    const { id, source, cutout, renderKey, render: options } = request;
    if (rendered?.key === renderKey) return rendered.canvas;
    if (rendered) releaseCanvas(rendered.canvas);
    rendered = null;

    post({ type: "progress", id, stage: "read" });
    const photo = await createImageBitmap(source);
    const cutoutBitmap = cutout ? await createImageBitmap(cutout) : null;
    post({ type: "progress", id, stage: "resize" });
    const composed = compose(photo, cutoutBitmap, options);
    const canvas = finish(composed, options);
    if (composed instanceof OffscreenCanvas) releaseCanvas(composed);
    photo.close();
    cutoutBitmap?.close();
    rendered = { key: renderKey, canvas };
    return canvas;
}

async function run(request: WorkerRequest) {
    const { id } = request;
    try {
        const canvas = await render(request);
        const result = await encodeCanvas(canvas, request.encode, (quality) =>
            post({ type: "progress", id, stage: "compress", quality }),
        );
        post({ type: "done", id, result });
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        post({ type: "error", id, message });
    }
}

/** One image at a time: a second one would replace `rendered` midway. */
let queue = Promise.resolve();
self.onmessage = (event: MessageEvent<WorkerRequest>) => {
    queue = queue.then(() => run(event.data));
};
