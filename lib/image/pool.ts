// lib/image/pool.ts
//
// Runs image jobs in a few web workers so the page never freezes.

import type {
    EncodedImage,
    EncodeStage,
    WorkerRequest,
    WorkerResponse,
} from "./types";

export type EncodeJob = Omit<WorkerRequest, "id">;
export type JobProgress = (stage: EncodeStage, quality?: number) => void;

export class CancelledError extends Error {
    constructor() {
        super("Cancelled");
    }
}

interface Task {
    job: EncodeJob;
    urgent: boolean;
    onProgress?: JobProgress;
    signal?: AbortSignal;
    resolve: (result: EncodedImage) => void;
    reject: (error: Error) => void;
}

interface Slot {
    worker: Worker;
    task: Task | null;
    lastKey: string | null;
}

/** Each job can hold a few copies of a photo, so small devices get one. */
function getPoolSize() {
    const memory =
        (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const cores = navigator.hardwareConcurrency || 2;
    return memory <= 4 ? 1 : Math.min(3, Math.max(1, cores - 1));
}

let slots: Slot[] = [];
let waiting: Task[] = [];
let nextId = 0;

function createSlot(): Slot {
    const worker = new Worker(new URL("./encode.worker.ts", import.meta.url), {
        type: "module",
    });
    const slot: Slot = { worker, task: null, lastKey: null };
    const settle = (action: (task: Task) => void) => {
        const { task } = slot;
        slot.task = null;
        if (task) action(task);
        pump();
    };
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const message = event.data;
        if (message.type === "progress") {
            slot.task?.onProgress?.(message.stage, message.quality);
        } else if (message.type === "done") {
            settle((task) => task.resolve(message.result));
        } else {
            settle((task) => task.reject(new Error(message.message)));
        }
    };
    // The worker itself died, for example because it ran out of memory.
    worker.onerror = (event) => {
        event.preventDefault();
        worker.terminate();
        slots = slots.filter((other) => other !== slot);
        settle((task) =>
            task.reject(new Error(event.message || "The worker stopped")),
        );
    };
    return slot;
}

function pump() {
    while (waiting.length > 0) {
        const urgentIndex = waiting.findIndex((task) => task.urgent);
        const task = waiting[Math.max(0, urgentIndex)];
        const free = slots.filter((slot) => !slot.task);
        // Prefer the worker that already has this image rendered.
        let slot =
            free.find((other) => other.lastKey === task.job.renderKey) ??
            free[0];
        if (!slot) {
            if (slots.length >= getPoolSize()) return;
            slot = createSlot();
            slots.push(slot);
        }
        waiting = waiting.filter((other) => other !== task);
        slot.task = task;
        slot.lastKey = task.job.renderKey;
        slot.worker.postMessage({
            ...task.job,
            id: nextId++,
        } satisfies WorkerRequest);
    }
}

function cancel(task: Task) {
    if (waiting.includes(task)) {
        waiting = waiting.filter((other) => other !== task);
    } else {
        // Encoding can't be interrupted, so stop the worker doing it.
        const slot = slots.find((other) => other.task === task);
        if (!slot) return;
        slot.worker.terminate();
        slots = slots.filter((other) => other !== slot);
    }
    task.reject(new CancelledError());
    pump();
}

export function encodeImage(
    job: EncodeJob,
    options: {
        urgent?: boolean;
        onProgress?: JobProgress;
        signal?: AbortSignal;
    } = {},
): Promise<EncodedImage> {
    const { urgent = false, onProgress, signal } = options;
    return new Promise((resolve, reject) => {
        if (signal?.aborted) return reject(new CancelledError());
        const task: Task = { job, urgent, onProgress, signal, resolve, reject };
        signal?.addEventListener("abort", () => cancel(task), { once: true });
        waiting.push(task);
        pump();
    });
}
