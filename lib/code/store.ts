// lib/code/store.ts
//
// Texts and settings of the code tools. They live outside React, so moving
// between tools keeps everything. Settings and recent items are saved in the
// browser; nothing is sent anywhere.

import { useCallback, useEffect, useMemo } from "react";
import { createStore, readSaved, save, useStore } from "../store";
import type { ToolId } from "./tools";

const SETTINGS_KEY = "ceratora.code.settings";
const RECENT_KEY = "ceratora.code.recent";
const MAX_RECENT = 20;
/** Longer texts would soon fill the browser's storage. */
const MAX_RECENT_LENGTH = 100_000;
const RECENT_DELAY_MS = 1200;
/** Tokens, passwords and keys are never saved. */
const PRIVATE_TOOLS: ToolId[] = ["jwt", "hash"];

/** The texts of one tool by field name; most have only "input". */
type Texts = Record<string, string>;

export interface RecentItem {
    /** The same while one text is being worked on. */
    id: string;
    tool: ToolId;
    title: string;
    info: string;
    time: number;
    texts: Texts;
    fileName?: string;
}

export interface SmartSettings {
    autoOpen: boolean;
    keepRecent: boolean;
}

interface ToolState {
    session: string;
    texts: Texts;
    fileName?: string;
}

interface CodeState {
    tools: Partial<Record<ToolId, ToolState>>;
    settings: Partial<Record<ToolId | "smart", object>>;
    recent: RecentItem[];
}

export const codeStore = createStore<CodeState>({
    tools: {},
    settings: {},
    recent: [],
});
const { get, set } = codeStore;

const newSession = () => crypto.randomUUID();
const EMPTY: ToolState = { session: "", texts: {} };
const DEFAULT_SMART: SmartSettings = { autoOpen: true, keepRecent: true };

let isLoaded = false;

/** Reads saved settings; runs once, after the first render. */
export function loadCode() {
    if (isLoaded) return;
    isLoaded = true;
    set({
        settings: readSaved(SETTINGS_KEY, {}),
        recent: readSaved<{ items: RecentItem[] }>(RECENT_KEY, { items: [] }).items,
    });
}

const saveRecent = (recent: RecentItem[]) => {
    set({ recent });
    save(RECENT_KEY, { items: recent });
};

/** Puts a new text into a tool, as if it was just opened with it. */
export function openText(tool: ToolId, texts: Texts, fileName?: string) {
    set(({ tools }) => ({
        tools: { ...tools, [tool]: { session: newSession(), texts, fileName } },
    }));
}

export function setText(tool: ToolId, text: string, field = "input") {
    set(({ tools }) => {
        const current = tools[tool] ?? EMPTY;
        const wasEmpty = Object.values(current.texts).every((value) => !value);
        return {
            tools: {
                ...tools,
                [tool]: {
                    ...current,
                    session: wasEmpty || !current.session ? newSession() : current.session,
                    texts: { ...current.texts, [field]: text },
                },
            },
        };
    });
}

export function useToolText(tool: ToolId, field = "input") {
    const text = useStore(codeStore, (state) => state.tools[tool]?.texts[field] ?? "");
    const change = useCallback(
        (next: string) => setText(tool, next, field),
        [tool, field],
    );
    return [text, change] as const;
}

export const useFileName = (tool: ToolId) =>
    useStore(codeStore, (state) => state.tools[tool]?.fileName);

/** `defaults` must be a constant. */
export function useToolSettings<T extends object>(tool: ToolId | "smart", defaults: T) {
    const saved = useStore(codeStore, (state) => state.settings[tool]);
    const settings = useMemo(() => ({ ...defaults, ...saved }) as T, [defaults, saved]);
    const change = useCallback(
        (next: Partial<T>) => {
            set((state) => ({
                settings: {
                    ...state.settings,
                    [tool]: { ...state.settings[tool], ...next },
                },
            }));
            save(SETTINGS_KEY, get().settings);
        },
        [tool],
    );
    return [settings, change] as const;
}

export const useSmartSettings = () => useToolSettings("smart", DEFAULT_SMART);

/** Saves the work to the recent list once it stays the same for a moment. */
export function useRecent(tool: ToolId, title: string, info: string | null) {
    const state = useStore(codeStore, ({ tools }) => tools[tool]);
    const [{ keepRecent }] = useSmartSettings();
    useEffect(() => {
        if (!state || info === null || !keepRecent || PRIVATE_TOOLS.includes(tool)) return;
        const length = Object.values(state.texts).reduce((sum, text) => sum + text.length, 0);
        if (length === 0 || length > MAX_RECENT_LENGTH) return;
        const timer = setTimeout(() => {
            const item: RecentItem = {
                id: state.session,
                tool,
                title,
                info,
                time: Date.now(),
                texts: state.texts,
                fileName: state.fileName,
            };
            const rest = get().recent.filter(({ id }) => id !== item.id);
            saveRecent([item, ...rest].slice(0, MAX_RECENT));
        }, RECENT_DELAY_MS);
        return () => clearTimeout(timer);
    }, [tool, title, info, state, keepRecent]);
}

export function openRecent(item: RecentItem) {
    set(({ tools }) => ({
        tools: {
            ...tools,
            [item.tool]: { session: item.id, texts: item.texts, fileName: item.fileName },
        },
    }));
}

export const clearRecent = () => saveRecent([]);
