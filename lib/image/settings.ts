// lib/image/settings.ts

import type { NameSettings } from "./names";
import type { ImageFormat } from "./types";

export type RecipeId = "web" | "lossless" | "social" | "custom";

export interface OutputSettings {
    format: ImageFormat;
    /** "fit" looks for the best quality under maxKB. */
    mode: "fit" | "manual";
    quality: number;
    /** null: no limit. */
    maxKB: number | null;
    maxWidth: number | null;
    maxHeight: number | null;
    /** Fill for transparent areas in JPEG. */
    matte: string;
}

export interface BatchSettings extends OutputSettings, NameSettings {
    recipe: RecipeId;
    keepFolders: boolean;
    downloadAs: "zip" | "files";
}

/** Quality when there is no size limit. */
const NO_LIMIT_QUALITY = 90;

export const RECIPES: Record<
    Exclude<RecipeId, "custom">,
    Omit<OutputSettings, "matte">
> = {
    web: {
        format: "webp",
        mode: "fit",
        quality: 80,
        maxKB: 35,
        maxWidth: null,
        maxHeight: null,
    },
    lossless: {
        format: "png",
        mode: "manual",
        quality: 100,
        maxKB: null,
        maxWidth: null,
        maxHeight: null,
    },
    social: {
        format: "jpeg",
        mode: "manual",
        quality: 85,
        maxKB: null,
        maxWidth: 1080,
        maxHeight: null,
    },
};

export const DEFAULT_SETTINGS: BatchSettings = {
    recipe: "web",
    ...RECIPES.web,
    matte: "#ffffff",
    name: "",
    prefix: "",
    suffix: "",
    tidy: false,
    keepFolders: true,
    downloadAs: "zip",
};

/** Applies a change; leaving a recipe's values makes it "custom". */
export function changeOutput(
    settings: BatchSettings,
    change: Partial<OutputSettings>,
): BatchSettings {
    const next = { ...settings, ...change };
    if (settings.recipe === "custom") return next;
    const recipe = RECIPES[settings.recipe];
    const same = (Object.keys(recipe) as (keyof typeof recipe)[]).every(
        (key) => next[key] === recipe[key],
    );
    return same ? next : { ...next, recipe: "custom" };
}

export const applyRecipe = (
    settings: BatchSettings,
    recipe: RecipeId,
): BatchSettings => ({
    ...settings,
    ...(recipe === "custom" ? {} : RECIPES[recipe]),
    recipe,
});

export function getEncodeOptions(settings: OutputSettings) {
    const { format, mode, quality, maxKB } = settings;
    if (mode === "manual") return { format, quality, maxBytes: null };
    return {
        format,
        quality: format === "png" ? 100 : NO_LIMIT_QUALITY,
        maxBytes: maxKB === null ? null : maxKB * 1024,
    };
}
