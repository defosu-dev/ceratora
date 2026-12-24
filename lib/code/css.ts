// lib/code/css.ts

import type { Targets } from "lightningcss-wasm";
import type { Position } from "./text";

export type CssBrowsers = "none" | "recent" | "wide";

export interface CssMinifyOptions {
    /** Browsers to add prefixes and older syntax for. */
    browsers: CssBrowsers;
    keepLicense: boolean;
    sourceMap: boolean;
    /** For the source map. */
    fileName: string;
}

export interface CssWarning extends Position {
    message: string;
}

const version = (major: number, minor = 0) => (major << 16) | (minor << 8);

const TARGETS: Record<CssBrowsers, Targets | undefined> = {
    none: undefined,
    recent: {
        chrome: version(132),
        edge: version(132),
        firefox: version(134),
        safari: version(18, 2),
        ios_saf: version(18, 2),
    },
    wide: {
        chrome: version(100),
        edge: version(100),
        firefox: version(100),
        safari: version(15),
        ios_saf: version(15),
    },
};

let minifier: Promise<typeof import("lightningcss-wasm")> | undefined;

/** Loads the minifier once; it is a few megabytes. */
export function loadMinifier() {
    minifier ??= (async () => {
        const css = await import("lightningcss-wasm");
        await css.default();
        return css;
    })().catch((error) => {
        // Let the next call try again, such as after going back online.
        minifier = undefined;
        throw error;
    });
    return minifier;
}

/** All licence comments, each on its own line. */
export const getLicenses = (source: string) =>
    [...new Set(source.match(/\/\*![\s\S]*?\*\//g))].map((comment) => `${comment}\n`).join("");

/** A source map for the same code with `lines` lines above it. */
function moveMappings(map: string, lines: number): string {
    const parsed = JSON.parse(map) as { mappings: string };
    return JSON.stringify({ ...parsed, mappings: ";".repeat(lines) + parsed.mappings.replace(/^;+/, "") });
}

export async function minifyCss(source: string, options: CssMinifyOptions) {
    const { transform } = await loadMinifier();
    const { code, map, warnings } = transform({
        filename: options.fileName,
        code: new TextEncoder().encode(source),
        minify: true,
        sourceMap: options.sourceMap,
        errorRecovery: true,
        targets: TARGETS[options.browsers],
    });
    // The minifier only keeps the licence comments that come before anything
    // else, so all of them are added here instead.
    const rules = new TextDecoder().decode(code).replace(/^(?:\/\*![\s\S]*?\*\/\s*)+/, "");
    const head = options.keepLicense ? getLicenses(source) : "";
    return {
        css: head + rules,
        map: map ? moveMappings(new TextDecoder().decode(map), head.split("\n").length - 1) : null,
        warnings: warnings.map(
            (warning): CssWarning => ({
                message: warning.message,
                line: warning.loc.line,
                column: warning.loc.column,
            }),
        ),
    };
}

export async function formatCss(
    source: string,
    options: { tabWidth: number; useTabs: boolean },
): Promise<string> {
    const [{ format }, postcss] = await Promise.all([
        import("prettier/standalone"),
        import("prettier/plugins/postcss"),
    ]);
    return format(source, {
        parser: "css",
        plugins: [postcss],
        tabWidth: options.tabWidth,
        useTabs: options.useTabs,
    });
}

/** Lines that only hold comments the minifier removes. */
export function getRemovedLines(source: string): number[] {
    const lines: number[] = [];
    for (const match of source.matchAll(/\/\*(?!!)[\s\S]*?\*\//g)) {
        const first = source.slice(0, match.index).split("\n").length;
        const count = match[0].split("\n").length;
        for (let i = 0; i < count; i++) lines.push(first + i);
    }
    return lines;
}
