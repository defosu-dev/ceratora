// lib/code/svg.ts

import type { PluginConfig } from "svgo/browser";
import type { Position } from "./text";

export interface SvgCleanOptions {
    removeEditorData: boolean;
    roundNumbers: boolean;
    keepViewBox: boolean;
    pretty: boolean;
}

export interface SvgProblem extends Position {
    message: string;
}

export class SvgError extends Error {
    constructor(readonly problem: SvgProblem) {
        super(problem.message);
    }
}

export async function cleanSvg(source: string, options: SvgCleanOptions): Promise<string> {
    const { optimize } = await import("svgo/browser");
    const plugins: PluginConfig[] = [
        options.removeEditorData
            ? "preset-default"
            : {
                  name: "preset-default",
                  params: {
                      overrides: {
                          removeComments: false,
                          removeMetadata: false,
                          removeEditorsNSData: false,
                          removeHiddenElems: false,
                          removeUnusedNS: false,
                      },
                  },
              },
        // Scripts and event attributes never belong in an image.
        "removeScripts",
    ];
    if (!options.keepViewBox) plugins.push("removeViewBox");
    try {
        return optimize(source, {
            multipass: true,
            floatPrecision: options.roundNumbers ? 2 : 6,
            js2svg: { pretty: options.pretty, indent: 2 },
            plugins,
        }).data;
    } catch (error) {
        const { reason, line, column } = error as { reason?: string; line?: number; column?: number };
        throw new SvgError({
            message: reason ?? String(error),
            line: line ?? 1,
            column: column ?? 1,
        });
    }
}

export const countScripts = (source: string) =>
    (source.match(/<script\b/gi)?.length ?? 0) +
    (source.match(/\son[a-z]+\s*=\s*["']/gi)?.length ?? 0);

/** Lines with comments, metadata and scripts that cleaning removes. */
export function getRemovedLines(source: string): number[] {
    const lines = new Set<number>();
    const pattern =
        /<!--[\s\S]*?-->|<metadata\b[\s\S]*?(?:<\/metadata>|\/>)|<script\b[\s\S]*?(?:<\/script>|\/>)|<sodipodi:[\s\S]*?>/gi;
    for (const match of source.matchAll(pattern)) {
        const first = source.slice(0, match.index).split("\n").length;
        match[0].split("\n").forEach((_, i) => lines.add(first + i));
    }
    return [...lines];
}

export interface SvgSize {
    width: number;
    height: number;
    viewBox: string | null;
}

const getRoot = (source: string) => /<svg\b[^>]*>/i.exec(source);

const getAttribute = (tag: string, name: string) =>
    new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(tag)?.slice(1).find((value) => value !== undefined);

export function getSvgSize(source: string): SvgSize | null {
    const tag = getRoot(source)?.[0];
    if (!tag) return null;
    const viewBox = getAttribute(tag, "viewBox") ?? null;
    const box = viewBox?.trim().split(/[\s,]+/).map(Number) ?? [];
    const read = (name: string) => {
        const value = getAttribute(tag, name);
        return value && /^\s*[\d.]+(px)?\s*$/.test(value) ? parseFloat(value) : null;
    };
    const [boxWidth, boxHeight] = [box[2] || 300, box[3] || 150];
    const width = read("width");
    const height = read("height");
    return {
        width: width ?? (height ? (height * boxWidth) / boxHeight : boxWidth),
        height: height ?? (width ? (width * boxHeight) / boxWidth : boxHeight),
        viewBox,
    };
}

/** Sets width and height, and a viewBox so the drawing scales with them. */
export function setSvgSize(source: string, width: number, height: number): string {
    const root = getRoot(source);
    const size = getSvgSize(source);
    if (!root || !size) return source;
    const isEmpty = root[0].endsWith("/>");
    let tag = root[0].replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/gi, "").replace(/\s*\/?>$/, "");
    tag += ` width="${width}" height="${height}"`;
    if (!size.viewBox) tag += ` viewBox="0 0 ${size.width} ${size.height}"`;
    return source.slice(0, root.index) + tag + (isEmpty ? "/>" : ">") + source.slice(root.index + root[0].length);
}

const COLOR =
    /(?<=(?:fill|stroke|stop-color|color|flood-color|lighting-color)\s*[=:]\s*["']?\s*)(#[\da-f]{3,8}\b|(?:rgb|hsl)a?\([^)]*\)|[a-z]+)/gi;
const NOT_COLORS = new Set(["none", "currentcolor", "inherit", "transparent", "context-fill", "url", "initial", "unset"]);

/** Colours in the order they appear, as they are written. */
export function getSvgColors(source: string): string[] {
    const found = source.match(COLOR) ?? [];
    return [...new Set(found.map((color) => color.toLowerCase()))].filter((color) => !NOT_COLORS.has(color));
}

export const replaceSvgColor = (source: string, from: string, to: string) =>
    source.replace(COLOR, (color) => (color.toLowerCase() === from.toLowerCase() ? to : color));

/** An image file for <img>: there scripts and outside files never load. */
export function getSvgBlob(source: string): Blob {
    const hasNamespace = /<svg\b[^>]*\sxmlns\s*=/i.test(source);
    const text = hasNamespace ? source : source.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    return new Blob([text], { type: "image/svg+xml" });
}
