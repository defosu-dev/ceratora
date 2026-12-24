// lib/store.ts

import { useSyncExternalStore } from "react";

export interface Store<T> {
    get(): T;
    set(update: Partial<T> | ((state: T) => Partial<T>)): void;
    subscribe(listener: () => void): () => void;
}

/** A small store outside React, so state survives moving between pages. */
export function createStore<T extends object>(initial: T): Store<T> {
    let state = initial;
    const listeners = new Set<() => void>();
    return {
        get: () => state,
        set(update) {
            const next = typeof update === "function" ? update(state) : update;
            state = { ...state, ...next };
            listeners.forEach((listener) => listener());
        },
        subscribe(listener) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };
}

/** `select` must return a stable value (a field, not a new object). */
export function useStore<T extends object, R>(
    store: Store<T>,
    select: (state: T) => R,
): R {
    return useSyncExternalStore(
        store.subscribe,
        () => select(store.get()),
        () => select(store.get()),
    );
}

export function readSaved<T extends object>(key: string, fallback: T): T {
    try {
        const saved = JSON.parse(localStorage.getItem(key) ?? "null");
        return saved && typeof saved === "object"
            ? { ...fallback, ...saved }
            : fallback;
    } catch {
        return fallback;
    }
}

export function save(key: string, value: unknown) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Storage can be full or turned off; settings just won't be kept.
    }
}
