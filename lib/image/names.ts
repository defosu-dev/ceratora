// lib/image/names.ts

import type { ImageFormat } from "./types";

export interface NameSettings {
    /** Replaces every name, "" keeps the originals. Several files get numbers. */
    name: string;
    prefix: string;
    suffix: string;
    /** Lowercase, with dashes instead of spaces. */
    tidy: boolean;
}

export interface NameSource {
    id: string;
    originalName: string;
    /** Folder inside a dropped folder or archive, "" for the root. */
    folder: string;
    /** A name typed by the user, without the extension. */
    customName?: string;
    /** Not processed, so it keeps its own name. */
    skipped?: boolean;
}

export interface OutputName {
    prefix: string;
    base: string;
    suffix: string;
    extension: string;
    full: string;
    folder: string;
    /** Another file before this one has the same name. */
    duplicate: boolean;
}

export const EXTENSIONS: Record<ImageFormat, string> = {
    webp: "webp",
    avif: "avif",
    png: "png",
    jpeg: "jpg",
};

export const stripExtension = (name: string) =>
    name.replace(/\.[^./\\]+$/, "") || name;

/** Drops characters that Windows, macOS or Linux don't allow in names. */
export const cleanName = (name: string) =>
    name.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "").trimStart();

export const tidyName = (name: string) =>
    name
        .toLowerCase()
        .replace(/[\s_]+/g, "-")
        .replace(/-{2,}/g, "-");

export function getOutputNames(
    sources: NameSource[],
    settings: NameSettings,
    format: ImageFormat,
): Map<string, OutputName> {
    const taken = new Set<string>();
    const names = new Map<string, OutputName>();
    const extension = EXTENSIONS[format];
    const tidy = (text: string) => (settings.tidy ? tidyName(text) : text);
    const named = settings.name.trim()
        ? sources.filter(({ customName, skipped }) => !customName && !skipped)
        : [];
    // Zeros keep the files in order in a folder: 01, 02 … 10.
    const digits = String(named.length).length;
    const getBase = (source: NameSource) => {
        const index = named.indexOf(source);
        if (index < 0) return source.customName ?? stripExtension(source.originalName);
        const name = settings.name.trim();
        return named.length === 1 ? name : `${name}-${String(index + 1).padStart(digits, "0")}`;
    };
    for (const source of sources) {
        const prefix = tidy(cleanName(settings.prefix));
        const suffix = tidy(cleanName(settings.suffix));
        const base = tidy(cleanName(getBase(source)));
        const full = `${prefix}${base}${suffix}.${extension}`;
        const key = `${source.folder}/${full}`.toLowerCase();
        names.set(source.id, {
            prefix,
            base,
            suffix,
            extension,
            full,
            folder: source.folder,
            duplicate: taken.has(key),
        });
        taken.add(key);
    }
    return names;
}

/** `name.webp`, or `name-2.webp` and so on when it is taken. */
export function getUniqueName(name: string, isTaken: (name: string) => boolean) {
    if (!isTaken(name)) return name;
    const base = stripExtension(name);
    const extension = name.slice(base.length);
    let counter = 2;
    while (isTaken(`${base}-${counter}${extension}`)) counter++;
    return `${base}-${counter}${extension}`;
}
