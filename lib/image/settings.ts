// lib/image/settings.ts

import type { NameSettings } from "./names";
import type { ImageFormat } from "./types";

export const FORMAT_LABELS: Record<ImageFormat, string> = { webp: "WebP", avif: "AVIF", png: "PNG", jpeg: "JPEG" };

/** Saved recipes have ids of their own. */
export type RecipeId = "web" | "lossless" | "social" | "custom" | `my-${string}`;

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
    /** Pack PNG tighter. */
    squeeze: boolean;
}

/** What a recipe decides; the rest is a habit that recipes leave alone. */
type RecipeValues = Omit<OutputSettings, "matte" | "squeeze">;

/** A recipe that the user saved under a name. */
export interface SavedRecipe extends OutputSettings {
    id: `my-${string}`;
    name: string;
}

export interface BatchSettings extends OutputSettings, NameSettings {
    recipe: RecipeId;
    keepFolders: boolean;
    downloadAs: "zip" | "files";
}

/** Quality when there is no size limit. They look alike. */
const NO_LIMIT_QUALITY: Record<ImageFormat, number> = { webp: 90, avif: 80, jpeg: 90, png: 100 };

export const RECIPES: Record<"web" | "lossless" | "social", RecipeValues> = {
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
    squeeze: false,
    name: "",
    prefix: "",
    suffix: "",
    tidy: false,
    keepFolders: true,
    downloadAs: "zip",
};

const isBuiltIn = (id: RecipeId): id is keyof typeof RECIPES => id in RECIPES;

/** Only the values: no id and no name. */
export const getOutput = ({
    format, mode, quality, maxKB, maxWidth, maxHeight, matte, squeeze,
}: OutputSettings): OutputSettings => ({ format, mode, quality, maxKB, maxWidth, maxHeight, matte, squeeze });

function getRecipeValues(id: RecipeId, saved: SavedRecipe[]): Partial<OutputSettings> | null {
    if (isBuiltIn(id)) return RECIPES[id];
    const own = saved.find((recipe) => recipe.id === id);
    return own ? getOutput(own) : null;
}

/** Applies a change; leaving a recipe's values makes it "custom". */
export function changeOutput(
    settings: BatchSettings,
    change: Partial<OutputSettings>,
    saved: SavedRecipe[],
): BatchSettings {
    const next = { ...settings, ...change };
    const values = getRecipeValues(settings.recipe, saved);
    const same =
        values !== null &&
        (Object.keys(values) as (keyof OutputSettings)[]).every((key) => next[key] === values[key]);
    return same ? next : { ...next, recipe: "custom" };
}

export function applyRecipe(
    settings: BatchSettings,
    recipe: RecipeId,
    saved: SavedRecipe[],
): BatchSettings {
    const values = getRecipeValues(recipe, saved);
    return values ? { ...settings, ...values, recipe } : { ...settings, recipe: "custom" };
}

const FORMATS: ImageFormat[] = ["webp", "avif", "png", "jpeg"];
const isSize = (value: unknown) => value === null || (typeof value === "number" && value > 0);

/** Drops recipes that were damaged or saved by a newer version. */
export const readRecipes = (value: unknown): SavedRecipe[] =>
    (Array.isArray(value) ? value : [])
        .filter((item) => item && typeof item === "object")
        .map((item) => ({ ...getOutput({ ...DEFAULT_SETTINGS, ...item }), id: item.id, name: item.name }))
        .filter(
            (item) =>
                typeof item.id === "string" &&
                item.id.startsWith("my-") &&
                typeof item.name === "string" &&
                item.name !== "" &&
                FORMATS.includes(item.format) &&
                (item.mode === "fit" || item.mode === "manual") &&
                typeof item.quality === "number" &&
                [item.maxKB, item.maxWidth, item.maxHeight].every(isSize) &&
                typeof item.matte === "string",
        );

export function getEncodeOptions(settings: OutputSettings) {
    const { format, mode, quality, maxKB } = settings;
    const squeeze = format === "png" && settings.squeeze;
    if (mode === "manual") return { format, quality, maxBytes: null, squeeze };
    return {
        format,
        quality: NO_LIMIT_QUALITY[format],
        maxBytes: maxKB === null ? null : maxKB * 1024,
        squeeze,
    };
}
