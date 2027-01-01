// lib/image/store.ts
//
// The image batch: files, their edits, settings, estimates and results. It
// lives outside React so that it survives switching to Code Tools and back.

import { useMemo } from "react";
import { BackgroundRemover } from "../backgroundRemover";
import { downloadBlob } from "../files";
import { createStore, readSaved, save, useStore } from "../store";
import { getBitmapSource, inspectImage, isSvg } from "./decode";
import { CropUtils } from "./geometry";
import {
    downloadZip,
    type IncomingFile,
    isArchive,
    isImage,
    readArchive,
} from "./import";
import { getOutputNames, getUniqueName } from "./names";
import { CancelledError, encodeImage, type JobProgress } from "./pool";
import {
    applyRecipe,
    type BatchSettings,
    changeOutput,
    DEFAULT_SETTINGS,
    getEncodeOptions,
    getOutput,
    type OutputSettings,
    readRecipes,
    type RecipeId,
    type SavedRecipe,
} from "./settings";
import type {
    BackgroundEdit,
    CropRect,
    EncodedImage,
    EncodeStage,
    PaintStroke,
    RenderOptions,
} from "./types";

export type CropAspect =
    | "free"
    | "original"
    | "1:1"
    | "4:3"
    | "3:4"
    | "3:2"
    | "16:9"
    | "9:16";

export interface Edits {
    crop: CropRect | null;
    cropAspect: CropAspect;
    cornerRadius: number;
    background: BackgroundEdit;
    strokes: PaintStroke[];
    /** The strokes before each change, for undo and redo. */
    past: PaintStroke[][];
    future: PaintStroke[][];
    /** Names the last change; the same one again is a part of it. */
    lastChange: string | null;
}

export interface Entry {
    id: string;
    file: File;
    folder: string;
    /** 0 until the file has been read. */
    width: number;
    height: number;
    thumbUrl: string | null;
    /** The browser can't open this file. */
    unreadable: boolean;
    selected: boolean;
    customName?: string;
    edits: Edits;
}

export interface Estimate {
    /** The settings this belongs to; see getJobKey. */
    key: string;
    status: "working" | "done" | "error";
    result?: EncodedImage;
}

export interface Result extends EncodedImage {
    id: string;
    name: string;
    folder: string;
    originalSize: number;
    originalName: string;
}

export interface LogLine {
    time: string;
    kind: "start" | "file" | "failed" | "waiting";
    name?: string;
    count?: number;
    bytes?: number;
    quality?: number;
    /** The original bytes were kept. */
    kept?: boolean;
}

export interface BatchRun {
    ids: string[];
    current: string | null;
    stage: EncodeStage | "background" | "pack";
    quality: number | null;
    done: string[];
    failed: string[];
    saved: number;
    log: LogLine[];
}

export type Tool = "preview" | "crop" | "compare" | "draw";
export type Phase = "edit" | "processing" | "results";

interface ImageState {
    entries: Entry[];
    activeId: string | null;
    tool: Tool;
    phase: Phase;
    settings: BatchSettings;
    /** Recipes the user saved. */
    recipes: SavedRecipe[];
    estimates: Record<string, Estimate>;
    run: BatchRun | null;
    results: Result[];
    failed: string[];
    /** Seconds the last batch took. */
    elapsed: number;
}

export const NEW_EDITS: Edits = {
    crop: null,
    cropAspect: "free",
    cornerRadius: 0,
    background: { removed: false, softness: 0, fill: { kind: "transparent" } },
    strokes: [],
    past: [],
    future: [],
    lastChange: null,
};

const SETTINGS_KEY = "ceratora-image-settings";
const RECIPES_KEY = "ceratora-image-recipes";

export const imageStore = createStore<ImageState>({
    entries: [],
    activeId: null,
    tool: "preview",
    phase: "edit",
    settings: DEFAULT_SETTINGS,
    recipes: [],
    estimates: {},
    run: null,
    results: [],
    failed: [],
    elapsed: 0,
});

export const useImageStore = <R>(select: (state: ImageState) => R) =>
    useStore(imageStore, select);

const { get, set } = imageStore;

export const getActive = (state: ImageState) =>
    state.entries.find((entry) => entry.id === state.activeId) ??
    state.entries[0] ??
    null;

export const useActiveEntry = () => useImageStore(getActive);

/** Files that will be processed. */
export const isIncluded = (entry: Entry) => entry.selected && !entry.unreadable;

export function useOutputNames() {
    const entries = useImageStore((state) => state.entries);
    const settings = useImageStore((state) => state.settings);
    return useMemo(() => getNames(entries, settings), [entries, settings]);
}

function getNames(entries: Entry[], settings: BatchSettings) {
    // Unselected files aren't saved, so they can't clash with anything.
    const ordered = [
        ...entries.filter(isIncluded),
        ...entries.filter((entry) => !isIncluded(entry)),
    ];
    return getOutputNames(
        ordered.map((entry) => ({
            id: entry.id,
            originalName: entry.file.name,
            folder: settings.keepFolders ? entry.folder : "",
            customName: entry.customName,
            skipped: !isIncluded(entry),
        })),
        settings,
        settings.format,
    );
}

/** Restores saved settings. Called once in the browser, after hydration. */
let settingsLoaded = false;
export function loadSettings() {
    if (settingsLoaded) return;
    settingsLoaded = true;
    const saved = readSaved(SETTINGS_KEY, DEFAULT_SETTINGS);
    const recipes = readRecipes(readSaved<{ list: unknown }>(RECIPES_KEY, { list: [] }).list);
    // A recipe's own values may have changed since they were saved.
    set({ recipes, settings: applyRecipe(saved, saved.recipe, recipes) });
    imageStore.subscribe(() => {
        // Names belong to one batch; the rest is a habit.
        const settings = { ...get().settings, name: "", prefix: "", suffix: "" };
        if (JSON.stringify(settings) !== lastSaved) {
            lastSaved = JSON.stringify(settings);
            save(SETTINGS_KEY, settings);
        }
    });
}
let lastSaved = "";

// ---------------------------------------------------------------- estimates

export function getRenderOptions(
    entry: Entry,
    settings: BatchSettings,
): RenderOptions {
    const { edits } = entry;
    return {
        crop: CropUtils.isFull(edits.crop) ? null : edits.crop,
        cornerRadius: edits.cornerRadius,
        strokes: edits.strokes.filter((stroke) => !stroke.hidden),
        background: edits.background,
        maxWidth: settings.maxWidth,
        maxHeight: settings.maxHeight,
        matte: settings.format === "jpeg" ? settings.matte : null,
    };
}

/** Changes whenever the output of this file would change. */
export const getJobKey = (entry: Entry, settings: BatchSettings) =>
    JSON.stringify([
        getRenderOptions(entry, settings),
        getEncodeOptions(settings),
    ]);

async function encodeEntry(
    entry: Entry,
    settings: BatchSettings,
    options: {
        urgent?: boolean;
        signal?: AbortSignal;
        onProgress?: JobProgress;
        onBackground?: () => void;
    } = {},
): Promise<EncodedImage> {
    const source = await getBitmapSource(entry.file);
    const render = getRenderOptions(entry, settings);
    let cutout: Blob | null = null;
    if (render.background.removed) {
        options.onBackground?.();
        cutout = await BackgroundRemover.remove(source);
    }
    return encodeImage(
        {
            source,
            original: isSvg(entry.file) ? null : entry.file,
            cutout,
            renderKey: entry.id + JSON.stringify(render),
            render,
            encode: getEncodeOptions(settings),
        },
        options,
    );
}

const ESTIMATE_DELAY_MS = 250;
let estimateTimer: ReturnType<typeof setTimeout> | undefined;
let estimateAbort = new Map<string, { key: string; controller: AbortController }>();

function setEstimate(id: string, estimate: Estimate) {
    set((state) => ({ estimates: { ...state.estimates, [id]: estimate } }));
}

/** Really encodes every selected file, so the shown sizes are exact. */
function updateEstimates() {
    const { entries, settings, estimates, phase } = get();
    if (phase !== "edit") return;
    const active = getActive(get());
    const wanted = entries
        .filter((entry) => entry.width > 0 && isIncluded(entry))
        .sort((a, b) => Number(b === active) - Number(a === active));

    // Stop work whose settings are out of date.
    const keys = new Map(
        wanted.map((entry) => [entry.id, getJobKey(entry, settings)]),
    );
    for (const [id, job] of estimateAbort) {
        if (keys.get(id) !== job.key) {
            job.controller.abort();
            estimateAbort.delete(id);
        }
    }

    for (const entry of wanted) {
        const key = keys.get(entry.id)!;
        const known = estimates[entry.id];
        if (known?.key === key && known.status !== "working") continue;
        if (estimateAbort.has(entry.id)) continue;
        const controller = new AbortController();
        estimateAbort.set(entry.id, { key, controller });
        setEstimate(entry.id, { key, status: "working", result: known?.result });
        encodeEntry(entry, settings, {
            urgent: entry === active,
            signal: controller.signal,
        })
            .then((result) =>
                setEstimate(entry.id, { key, status: "done", result }),
            )
            .catch((error) => {
                if (error instanceof CancelledError) return;
                setEstimate(entry.id, { key, status: "error" });
            })
            .finally(() => {
                if (estimateAbort.get(entry.id)?.controller === controller) {
                    estimateAbort.delete(entry.id);
                }
            });
    }
}

function scheduleEstimates() {
    clearTimeout(estimateTimer);
    estimateTimer = setTimeout(updateEstimates, ESTIMATE_DELAY_MS);
}

function stopEstimates() {
    clearTimeout(estimateTimer);
    for (const { controller } of estimateAbort.values()) controller.abort();
    estimateAbort = new Map();
}

/** Tries an image that failed again, such as after a lost connection. */
export function retryEstimate(id: string) {
    set((state) => {
        const estimates = { ...state.estimates };
        delete estimates[id];
        return { estimates };
    });
    scheduleEstimates();
}

/** Whether the image failed with its current settings. */
export const hasFailed = (
    entry: Entry,
    settings: BatchSettings,
    estimates: Record<string, Estimate>,
) =>
    estimates[entry.id]?.status === "error" &&
    estimates[entry.id].key === getJobKey(entry, settings);

/** An estimate that matches the current settings and is finished. */
export function getCurrentEstimate(
    entry: Entry,
    settings: BatchSettings,
    estimates: Record<string, Estimate>,
): EncodedImage | null {
    const estimate = estimates[entry.id];
    return estimate?.status === "done" &&
        estimate.key === getJobKey(entry, settings)
        ? estimate.result!
        : null;
}

// ------------------------------------------------------------------- files

function updateEntry(id: string, change: (entry: Entry) => Partial<Entry>) {
    set((state) => ({
        entries: state.entries.map((entry) =>
            entry.id === id ? { ...entry, ...change(entry) } : entry,
        ),
    }));
}

export interface AddSummary {
    added: number;
    /** Archives in which no images were found. */
    emptyArchives: string[];
    /** Files that aren't images. */
    skipped: number;
}

/** Adds images to the batch; archives are unpacked first. */
export async function addFiles(incoming: IncomingFile[]): Promise<AddSummary> {
    const images: IncomingFile[] = [];
    const emptyArchives: string[] = [];
    let skipped = 0;
    for (const item of incoming) {
        if (isArchive(item.file)) {
            const unpacked = await readArchive(item.file);
            if (unpacked.length === 0) emptyArchives.push(item.file.name);
            images.push(...unpacked);
        } else if (isImage(item.file.name, item.file.type)) {
            images.push(item);
        } else {
            skipped++;
        }
    }
    if (images.length > 0) {
        const entries = images.map(
            ({ file, folder }): Entry => ({
                id: crypto.randomUUID(),
                file,
                folder,
                width: 0,
                height: 0,
                thumbUrl: null,
                unreadable: false,
                selected: true,
                edits: NEW_EDITS,
            }),
        );
        set((state) => {
            // Adding to a finished batch starts a new one.
            const old = state.phase === "results" ? [] : state.entries;
            return {
                entries: [...old, ...entries],
                activeId: entries[0].id,
                phase: "edit",
                results: [],
                failed: [],
                tool: state.tool === "draw" ? "preview" : state.tool,
            };
        });
        void inspectAll(entries);
    }
    return { added: images.length, emptyArchives, skipped };
}

async function inspectAll(entries: Entry[]) {
    // One by one: decoding many large photos at once can exhaust memory.
    for (const { id, file } of entries) {
        if (!get().entries.some((entry) => entry.id === id)) continue;
        try {
            const { width, height, thumb } = await inspectImage(file);
            const thumbUrl = URL.createObjectURL(thumb);
            updateEntry(id, () => ({ width, height, thumbUrl }));
        } catch {
            updateEntry(id, () => ({ unreadable: true, selected: false }));
        }
        scheduleEstimates();
    }
}

export function removeEntries(ids: string[]) {
    const gone = new Set(ids);
    set((state) => {
        const index = state.entries.findIndex(
            (entry) => entry.id === state.activeId,
        );
        const entries = state.entries.filter((entry) => {
            if (!gone.has(entry.id)) return true;
            if (entry.thumbUrl) URL.revokeObjectURL(entry.thumbUrl);
            return false;
        });
        const estimates = { ...state.estimates };
        for (const id of ids) delete estimates[id];
        return {
            entries,
            estimates,
            activeId: gone.has(state.activeId ?? "")
                ? (entries[Math.min(index, entries.length - 1)]?.id ?? null)
                : state.activeId,
            tool: entries.length === 0 ? "preview" : state.tool,
        };
    });
    scheduleEstimates();
}

export function startNewBatch() {
    stopEstimates();
    removeEntries(get().entries.map((entry) => entry.id));
    set((state) => ({
        phase: "edit",
        results: [],
        failed: [],
        run: null,
        tool: "preview",
        settings: { ...state.settings, name: "", prefix: "", suffix: "" },
    }));
    void BackgroundRemover.unload();
}

export const setActive = (id: string) => {
    set({ activeId: id });
    scheduleEstimates();
};

export const setTool = (tool: Tool) => {
    if (get().phase === "edit" && get().entries.length > 0) set({ tool });
};

export function toggleSelected(id: string) {
    updateEntry(id, (entry) => ({ selected: !entry.selected }));
    scheduleEstimates();
}

export function selectAll(selected = true) {
    set((state) => ({
        entries: state.entries.map((entry) =>
            entry.unreadable ? entry : { ...entry, selected },
        ),
    }));
    scheduleEstimates();
}

export const renameEntry = (id: string, name: string) =>
    updateEntry(id, () => ({ customName: name.trim() || undefined }));

// ---------------------------------------------------------------- settings

export function pickRecipe(recipe: RecipeId) {
    set((state) => ({ settings: applyRecipe(state.settings, recipe, state.recipes) }));
    scheduleEstimates();
}

function setRecipes(recipes: SavedRecipe[]) {
    set({ recipes });
    save(RECIPES_KEY, { list: recipes });
}

/** Saves the current output settings. The same name replaces the old recipe. */
export function saveRecipe(name: string) {
    const { recipes, settings } = get();
    const old = recipes.find((recipe) => recipe.name.toLowerCase() === name.toLowerCase());
    const recipe: SavedRecipe = { ...getOutput(settings), id: old?.id ?? `my-${crypto.randomUUID()}`, name };
    setRecipes(old ? recipes.map((item) => (item === old ? recipe : item)) : [...recipes, recipe]);
    set({ settings: { ...settings, recipe: recipe.id } });
}

/** The settings stay as they are, so the recipe can be saved again. */
export function deleteRecipe(id: RecipeId) {
    setRecipes(get().recipes.filter((recipe) => recipe.id !== id));
    set((state) => ({ settings: applyRecipe(state.settings, state.settings.recipe, state.recipes) }));
}

export function setOutput(change: Partial<OutputSettings>) {
    set((state) => ({ settings: changeOutput(state.settings, change, state.recipes) }));
    scheduleEstimates();
}

export const setSettings = (change: Partial<BatchSettings>) =>
    set((state) => ({ settings: { ...state.settings, ...change } }));

/** Back to the default recipe, without edits on any image. */
export function resetAll() {
    set((state) => ({
        settings: DEFAULT_SETTINGS,
        entries: state.entries.map((entry) => ({
            ...entry,
            edits: NEW_EDITS,
            customName: undefined,
        })),
    }));
    scheduleEstimates();
}

/** Who a per-image edit applies to. */
export type Scope = "one" | "selected";

export function editImages(scope: Scope, change: (entry: Entry) => Partial<Edits>) {
    const active = getActive(get());
    set((state) => ({
        entries: state.entries.map((entry) =>
            entry === active || (scope === "selected" && isIncluded(entry))
                ? { ...entry, edits: { ...entry.edits, ...change(entry) } }
                : entry,
        ),
    }));
    scheduleEstimates();
}

const MAX_UNDO = 100;

/**
 * Changes strokes and texts so that it can be undone. Changes in a row with
 * the same `name`, such as from dragging a slider, are undone together.
 */
export const changeStrokes = (change: (strokes: PaintStroke[]) => PaintStroke[], name: string | null = null) =>
    editImages("one", ({ edits }) => ({
        strokes: change(edits.strokes),
        past: name !== null && name === edits.lastChange ? edits.past : [...edits.past, edits.strokes].slice(-MAX_UNDO),
        future: [],
        lastChange: name,
    }));

export const addStroke = (stroke: PaintStroke) => changeStrokes((strokes) => [...strokes, stroke]);

export const updateStroke = (id: string, change: (stroke: PaintStroke) => PaintStroke, name?: string) =>
    changeStrokes(
        (strokes) => strokes.map((stroke) => (stroke.id === id ? change(stroke) : stroke)),
        name && `${name}/${id}`,
    );

export const undoStroke = () =>
    editImages("one", ({ edits: { strokes, past, future } }) =>
        past.length > 0
            ? { strokes: past.at(-1)!, past: past.slice(0, -1), future: [...future, strokes], lastChange: null }
            : {},
    );

export const redoStroke = () =>
    editImages("one", ({ edits: { strokes, past, future } }) =>
        future.length > 0
            ? { strokes: future.at(-1)!, past: [...past, strokes], future: future.slice(0, -1), lastChange: null }
            : {},
    );

// -------------------------------------------------------------- processing

let runAbort: AbortController | null = null;

const now = () => new Date().toTimeString().slice(0, 8);

const updateRun = (change: (run: BatchRun) => Partial<BatchRun>) =>
    set((state) =>
        state.run ? { run: { ...state.run, ...change(state.run) } } : {},
    );

export async function processBatch(): Promise<"done" | "cancelled" | "failed"> {
    const { entries, settings } = get();
    const batch = entries.filter(isIncluded);
    if (batch.length === 0 || get().phase === "processing") return "failed";

    stopEstimates();
    const { estimates } = get();
    const controller = new AbortController();
    runAbort = controller;
    const startedAt = performance.now();
    set({
        phase: "processing",
        run: {
            ids: batch.map((entry) => entry.id),
            current: batch[0].id,
            stage: "read",
            quality: null,
            done: [],
            failed: [],
            saved: 0,
            log: [
                {
                    time: now(),
                    kind: "start",
                    count: batch.length,
                    bytes: batch.reduce((sum, e) => sum + e.file.size, 0),
                },
            ],
        },
    });

    const encoded = new Map<string, EncodedImage>();
    const finishOne = (entry: Entry, image: EncodedImage) => {
        encoded.set(entry.id, image);
        updateRun((run) => ({
            done: [...run.done, entry.id],
            saved: run.saved + entry.file.size - image.blob.size,
            log: [
                ...run.log,
                {
                    time: now(),
                    kind: "file",
                    name: entry.file.name,
                    quality: image.quality,
                    kept: image.adjusted === "kept",
                    bytes: image.blob.size,
                },
            ],
        }));
    };

    // Sizes shown before processing come from real files, so reuse them.
    const rest: Entry[] = [];
    for (const entry of batch) {
        const known = getCurrentEstimate(entry, settings, estimates);
        if (known) finishOne(entry, known);
        else rest.push(entry);
    }

    await Promise.all(
        rest.map(async (entry) => {
            const follow = (change: Partial<BatchRun>) =>
                updateRun(() => ({ current: entry.id, ...change }));
            try {
                const image = await encodeEntry(entry, settings, {
                    signal: controller.signal,
                    onProgress: (stage, quality) =>
                        follow({ stage, quality: quality ?? null }),
                    onBackground: () => follow({ stage: "background" }),
                });
                if (!controller.signal.aborted) finishOne(entry, image);
            } catch (error) {
                if (controller.signal.aborted) return;
                console.error(`[images] ${entry.file.name}:`, error);
                updateRun((run) => ({
                    failed: [...run.failed, entry.id],
                    log: [
                        ...run.log,
                        { time: now(), kind: "failed", name: entry.file.name },
                    ],
                }));
            }
        }),
    );
    runAbort = null;

    const cancelled = controller.signal.aborted;
    const names = getNames(entries, settings);
    const taken = new Set<string>();
    const results = batch.flatMap((entry): Result[] => {
        const image = encoded.get(entry.id);
        if (!image) return [];
        const { full, folder } = names.get(entry.id)!;
        const isTaken = (name: string) =>
            taken.has(`${folder}/${name}`.toLowerCase());
        const name = getUniqueName(full, isTaken);
        taken.add(`${folder}/${name}`.toLowerCase());
        return [
            {
                ...image,
                id: entry.id,
                name,
                folder,
                originalName: entry.file.name,
                originalSize: entry.file.size,
            },
        ];
    });
    set((state) => ({
        phase: results.length > 0 ? "results" : "edit",
        results,
        failed: state.run?.failed ?? [],
        run: null,
        tool: "preview",
        activeId: results[0]?.id ?? state.activeId,
        elapsed: (performance.now() - startedAt) / 1000,
        // Results are estimates too, so going back to editing is instant.
        estimates: {
            ...state.estimates,
            ...Object.fromEntries(
                batch
                    .filter((entry) => encoded.has(entry.id))
                    .map((entry) => [
                        entry.id,
                        {
                            key: getJobKey(entry, settings),
                            status: "done" as const,
                            result: encoded.get(entry.id)!,
                        },
                    ]),
            ),
        },
    }));
    if (results.length === 0) scheduleEstimates();
    return cancelled ? "cancelled" : results.length > 0 ? "done" : "failed";
}

export const cancelBatch = () => {
    runAbort?.abort();
    // A running background model can only be stopped with its worker.
    void BackgroundRemover.unload();
};

export function backToEditing() {
    set({ phase: "edit", results: [], failed: [] });
    scheduleEstimates();
}

export async function downloadResults() {
    const { results, settings } = get();
    if (settings.downloadAs === "files" || results.length === 1) {
        for (const result of results) {
            downloadBlob(result.blob, result.name);
            // Browsers drop downloads that start at the same moment.
            await new Promise((resolve) => setTimeout(resolve, 150));
        }
        return;
    }
    await downloadZip(results, "ceratora.zip", settings.keepFolders);
}

// ------------------------------------------------------------------ status

/** What the top bar shows about the batch. */
export function useBatchStatus() {
    const entries = useImageStore((state) => state.entries);
    const run = useImageStore((state) => state.run);
    return {
        count: entries.length,
        bytes: entries.reduce((sum, entry) => sum + entry.file.size, 0),
        progress: run ? getRunProgress(run) : null,
    };
}

export const getRunProgress = (run: BatchRun) =>
    (run.done.length + run.failed.length) / run.ids.length;
