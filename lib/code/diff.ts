// lib/code/diff.ts

import { createTwoFilesPatch, diffArrays, diffWordsWithSpace } from "diff";

export interface DiffOptions {
    ignoreSpace: boolean;
    ignoreCase: boolean;
    words: boolean;
}

/** Part of a line, as character positions. */
export interface Range {
    start: number;
    end: number;
}

export interface DiffRow {
    kind: "same" | "changed" | "added" | "removed";
    /** Line numbers from 1; null when the side has no such line. */
    before: number | null;
    after: number | null;
    beforeRanges: Range[];
    afterRanges: Range[];
}

const NO_RANGES: Range[] = [];

function getWordRanges(before: string, after: string) {
    const beforeRanges: Range[] = [];
    const afterRanges: Range[] = [];
    let b = 0;
    let a = 0;
    for (const part of diffWordsWithSpace(before, after)) {
        const { length } = part.value;
        if (part.removed) {
            beforeRanges.push({ start: b, end: (b += length) });
        } else if (part.added) {
            afterRanges.push({ start: a, end: (a += length) });
        } else {
            b += length;
            a += length;
        }
    }
    return { beforeRanges, afterRanges };
}

export const splitLines = (text: string) => text.replace(/\r\n?/g, "\n").split("\n");

export function getDiff(before: string, after: string, options: DiffOptions): DiffRow[] {
    const beforeLines = splitLines(before);
    const afterLines = splitLines(after);
    const normalize = (line: string) => {
        const text = options.ignoreSpace ? line.trim().replace(/\s+/g, " ") : line;
        return options.ignoreCase ? text.toLowerCase() : text;
    };
    const parts = diffArrays(beforeLines.map(normalize), afterLines.map(normalize));
    const rows: DiffRow[] = [];
    let b = 1;
    let a = 1;
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const count = part.value.length;
        if (!part.added && !part.removed) {
            for (let n = 0; n < count; n++) {
                rows.push({ kind: "same", before: b++, after: a++, beforeRanges: NO_RANGES, afterRanges: NO_RANGES });
            }
            continue;
        }
        const next = parts[i + 1];
        const isPair = next && ((part.removed && next.added) || (part.added && next.removed));
        const removed = part.removed ? count : isPair ? next.value.length : 0;
        const added = part.added ? count : isPair ? next.value.length : 0;
        if (isPair) i++;
        const changed = Math.min(removed, added);
        for (let n = 0; n < Math.max(removed, added); n++) {
            const isChanged = n < changed;
            const ranges =
                isChanged && options.words
                    ? getWordRanges(beforeLines[b - 1], afterLines[a - 1])
                    : { beforeRanges: NO_RANGES, afterRanges: NO_RANGES };
            rows.push({
                kind: isChanged ? "changed" : n < removed ? "removed" : "added",
                before: n < removed ? b++ : null,
                after: n < added ? a++ : null,
                ...ranges,
            });
        }
    }
    return rows;
}

export const countRows = (rows: DiffRow[], kind: DiffRow["kind"]) =>
    rows.reduce((count, row) => count + (row.kind === kind ? 1 : 0), 0);

/** A patch in the unified format that git and patch understand. */
export const getPatch = (before: string, after: string, fileName: string) =>
    createTwoFilesPatch(`a/${fileName}`, `b/${fileName}`, before, after, "", "", {
        context: 3,
    }).replace(/^=+\n/, "");
