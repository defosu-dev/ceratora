"use client";

import { useEffect, useState } from "react";

export interface AsyncState<T> {
    /** The last result; stays while a newer one is on its way. */
    value: T | null;
    error: unknown;
    pending: boolean;
}

/**
 * Runs `task` when `key` changes, shortly after the last change, and ignores
 * results that came too late.
 */
export function useAsync<T>(
    key: string,
    task: ((signal: AbortSignal) => Promise<T>) | null,
    delay = 120,
): AsyncState<T> {
    const [state, setState] = useState<{ key: string; value: T | null; error: unknown }>({
        key: "",
        value: null,
        error: null,
    });
    const isActive = task !== null;
    useEffect(() => {
        if (!task) return;
        const controller = new AbortController();
        const timer = setTimeout(() => {
            task(controller.signal).then(
                (value) => {
                    if (!controller.signal.aborted) setState({ key, value, error: null });
                },
                (error: unknown) => {
                    if (!controller.signal.aborted) setState({ key, value: null, error });
                },
            );
        }, delay);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
        // The key stands for everything the task reads.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, isActive, delay]);
    if (!isActive) return { value: null, error: null, pending: false };
    const pending = state.key !== key;
    return { value: state.value, error: pending ? null : state.error, pending };
}
