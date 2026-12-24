// lib/code/text.ts

/** Position in a text as people count it: from 1. */
export interface Position {
    line: number;
    column: number;
}

export function getPosition(text: string, offset: number): Position {
    const before = text.slice(0, offset);
    const start = before.lastIndexOf("\n") + 1;
    return { line: before.split("\n").length, column: offset - start + 1 };
}

/** Offset of a line and column that count from 1. */
export function getOffset(text: string, { line, column }: Position): number {
    let start = 0;
    for (let i = 1; i < line; i++) {
        const end = text.indexOf("\n", start);
        if (end === -1) return text.length;
        start = end + 1;
    }
    return Math.min(text.length, start + column - 1);
}

export const countLines = (text: string) =>
    text === "" ? 0 : text.split("\n").length;

export const getByteLength = (text: string) => new Blob([text]).size;

export async function getGzipSize(text: string): Promise<number> {
    const stream = new Blob([text])
        .stream()
        .pipeThrough(new CompressionStream("gzip"));
    return (await new Response(stream).arrayBuffer()).byteLength;
}

/** A piece of text to replace with another. */
export interface Edit {
    start: number;
    end: number;
    text: string;
}

/** Applies edits; one that overlaps an earlier edit is skipped. */
export function applyEdits(text: string, edits: Edit[]): string {
    let result = "";
    let position = 0;
    for (const edit of edits.toSorted((a, b) => a.start - b.start)) {
        if (edit.start < position) continue;
        result += text.slice(position, edit.start) + edit.text;
        position = edit.end;
    }
    return result + text.slice(position);
}
