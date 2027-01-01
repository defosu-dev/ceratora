// lib/backgroundRemover.ts
//
// Main-thread API for in-browser background removal. The model runs in a
// Web Worker (see backgroundRemoval.worker.ts); nothing leaves the device.
//
// WebAssembly linear memory can only grow and never shrinks while a worker is
// alive, so the worker is gracefully disposed and terminated after a short
// idle period (or on explicit unload) to return ~1–1.5 GB of RAM to the OS.

import { BG_MODELS, type BgDevice } from "./backgroundModels";
import type {
    BgWorkerRequest,
    BgWorkerResponse,
} from "./backgroundRemoval.worker";

export interface BgRemovalStatus {
    state: "idle" | "loading" | "ready" | "error";
    /** Model download progress, 0–100. */
    progress: number;
    device?: BgDevice;
    error?: string;
}

/**
 * Optional self-hosted model location, e.g. "/models/". The folder must
 * mirror the Hugging Face repo: /models/onnx-community/BiRefNet_lite/...
 * By default the model is downloaded from the Hugging Face Hub once and
 * then served from the browser cache.
 */
const MODEL_HOST = process.env.NEXT_PUBLIC_BG_MODEL_HOST || undefined;

/** Cache API bucket Transformers.js stores downloaded files in. */
const MODEL_CACHE_NAME = "transformers-cache";

/** Terminate the idle worker after 10s so WASM/WebGPU memory is freed. */
const IDLE_UNLOAD_MS = 10_000;
/** Grace period for model.dispose() inside the worker before terminate(). */
const DISPOSE_GRACE_MS = 500;

let worker: Worker | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let status: BgRemovalStatus = { state: "idle", progress: 0 };
let nextId = 0;
const listeners = new Set<() => void>();
const pending = new Map<
    number,
    { resolve: (blob: Blob) => void; reject: (error: Error) => void }
>();
/** One cut-out per source blob, shared by the preview and processing. */
const cache = new WeakMap<Blob, Promise<Blob>>();

function setStatus(next: Partial<BgRemovalStatus>) {
    status = { ...status, ...next };
    listeners.forEach((listener) => listener());
}

function clearIdleTimer() {
    if (idleTimer !== null) {
        clearTimeout(idleTimer);
        idleTimer = null;
    }
}

function scheduleIdleUnload() {
    clearIdleTimer();
    if (!worker || pending.size > 0) return;
    idleTimer = setTimeout(() => {
        idleTimer = null;
        if (pending.size === 0) {
            void BackgroundRemover.unload();
        }
    }, IDLE_UNLOAD_MS);
}

function send(message: BgWorkerRequest) {
    clearIdleTimer();
    getWorker().postMessage(message);
}

function getWorker(): Worker {
    if (worker) return worker;
    const created = new Worker(
        new URL("./backgroundRemoval.worker.ts", import.meta.url),
        { type: "module" },
    );
    created.onmessage = (event: MessageEvent<BgWorkerResponse>) => {
        // Ignore messages from a worker that has already been detached/unloaded.
        if (worker !== created) return;
        const message = event.data;
        switch (message.type) {
            case "progress":
                setStatus({ state: "loading", progress: message.progress });
                break;
            case "ready":
                setStatus({
                    state: "ready",
                    progress: 100,
                    device: message.device,
                    error: undefined,
                });
                scheduleIdleUnload();
                break;
            case "result":
                pending.get(message.id)?.resolve(message.blob);
                pending.delete(message.id);
                scheduleIdleUnload();
                break;
            case "error":
                console.error("[bg-removal]", message.message);
                if (message.id !== undefined) {
                    pending.get(message.id)?.reject(new Error(message.message));
                    pending.delete(message.id);
                }
                if (status.state !== "ready") {
                    setStatus({ state: "error", error: message.message });
                }
                scheduleIdleUnload();
                break;
        }
    };
    worker = created;
    return created;
}

export const BackgroundRemover = {
    /**
     * Approximate one-time download: fp16 with WebGPU, fp32 without. Browsers
     * can have the API and still no graphics card to use, so it asks for one.
     */
    async getDownloadSizeMB(): Promise<number> {
        const { gpu } = navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } };
        const adapter = await gpu?.requestAdapter().catch(() => null);
        return BG_MODELS[adapter ? "webgpu" : "wasm"].sizeMB;
    },

    /** Whether a cut-out for this exact Blob is already cached in memory. */
    hasCached(blob: Blob): boolean {
        return cache.has(blob);
    },

    /** Whether the model was downloaded before (so no consent is needed). */
    async isModelCached(): Promise<boolean> {
        if (status.state === "ready") return true;
        if (typeof caches === "undefined") return false;
        try {
            const modelCache = await caches.open(MODEL_CACHE_NAME);
            const requests = await modelCache.keys();
            const ids = Object.values(BG_MODELS).map((model) => model.id);
            return requests.some(
                (request) =>
                    request.url.endsWith(".onnx") &&
                    ids.some((id) => request.url.includes(id)),
            );
        } catch {
            return false;
        }
    },

    subscribe(listener: () => void) {
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    },

    getStatus(): BgRemovalStatus {
        return status;
    },

    /** Starts downloading the model (no-op if already loading or loaded). */
    load(): void {
        clearIdleTimer();
        if (status.state === "loading" || status.state === "ready") {
            if (status.state === "ready") scheduleIdleUnload();
            return;
        }
        setStatus({ state: "loading", progress: 0, error: undefined });
        send({ type: "load", remoteHost: MODEL_HOST });
    },

    /**
     * Disposes the ONNX Runtime session and terminates the Web Worker so
     * WASM linear memory and WebGPU buffers are returned to the OS.
     */
    unload(): Promise<void> {
        clearIdleTimer();
        const activeWorker = worker;
        worker = null;

        const hadPending = pending.size > 0;
        if (hadPending) {
            const err = new Error("Background removal worker unloaded");
            pending.forEach((entry) => entry.reject(err));
            pending.clear();
        }

        // An error stays, so the person can still read what went wrong.
        if (status.state !== "error" && (status.state !== "idle" || status.progress !== 0)) {
            setStatus({
                state: "idle",
                progress: 0,
                device: undefined,
                error: undefined,
            });
        }

        if (!activeWorker) return Promise.resolve();

        // If an inference was still running, terminate immediately rather than
        // waiting on a blocked worker thread.
        if (hadPending) {
            activeWorker.terminate();
            return Promise.resolve();
        }

        return new Promise<void>((resolve) => {
            let done = false;
            const finish = () => {
                if (done) return;
                done = true;
                clearTimeout(fallbackTimer);
                activeWorker.onmessage = null;
                activeWorker.terminate();
                resolve();
            };

            const fallbackTimer = setTimeout(finish, DISPOSE_GRACE_MS);
            activeWorker.onmessage = (event: MessageEvent<BgWorkerResponse>) => {
                if (event.data.type === "unloaded") finish();
            };
            try {
                activeWorker.postMessage({ type: "unload" } satisfies BgWorkerRequest);
            } catch {
                finish();
            }
        });
    },

    /** Returns a PNG of the image with a transparent background. */
    remove(blob: Blob): Promise<Blob> {
        const cached = cache.get(blob);
        if (cached) return cached;

        this.load();
        const id = nextId++;
        const result = new Promise<Blob>((resolve, reject) => {
            pending.set(id, { resolve, reject });
            send({ type: "remove", id, blob });
        });
        cache.set(blob, result);
        result.catch(() => cache.delete(blob));
        return result;
    },
};
