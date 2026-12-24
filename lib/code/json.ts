// lib/code/json.ts
//
// A JSON parser that keeps going after a mistake, so all problems are found at
// once and each can offer a fix. Numbers and strings stay as they were typed:
// JSON.parse would change 12345678901234567890 or 1.0.

import { applyEdits, type Edit } from "./text";

export type JsonProblemCode =
    | "singleQuotes"
    | "curlyQuotes"
    | "unquotedKey"
    | "trailingComma"
    | "missingComma"
    | "extraComma"
    | "missingColon"
    | "comment"
    | "literal"
    | "number"
    | "controlCharacter"
    | "badEscape"
    | "openString"
    | "openBracket"
    | "wrongBracket"
    | "extraText"
    | "missingValue"
    | "unexpected"
    | "tooDeep";

export interface JsonProblem {
    code: JsonProblemCode;
    start: number;
    end: number;
    fix?: Edit;
}

export type JsonNode =
    | { type: "object"; entries: { key: string; value: JsonNode }[] }
    | { type: "array"; items: JsonNode[] }
    /** A string, number or literal as JSON text. */
    | { type: "scalar"; raw: string };

const LITERALS: Record<string, string> = {
    True: "true",
    TRUE: "true",
    False: "false",
    FALSE: "false",
    None: "null",
    NULL: "null",
    Null: "null",
    nil: "null",
    undefined: "null",
    NaN: "null",
    Infinity: "null",
};
const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/;
const WORD = /[^\s,:{}[\]"'“”‘’/]+/y;
const CLOSING: Record<string, string> = { '"': '"', "'": "'", "“": "”", "”": "”", "‘": "’", "’": "’" };
const MAX_DEPTH = 1000;
const MAX_PROBLEMS = 200;

/** Stops parsing where nothing sensible can follow. */
class Stop extends Error {}

export function parseJson(text: string): {
    node: JsonNode | null;
    problems: JsonProblem[];
} {
    const problems: JsonProblem[] = [];
    let i = 0;

    const report = (
        code: JsonProblemCode,
        start: number,
        end: number,
        replacement?: string,
    ) => {
        problems.push({
            code,
            start,
            end: Math.max(end, start),
            ...(replacement !== undefined && {
                fix: { start, end, text: replacement },
            }),
        });
        if (problems.length >= MAX_PROBLEMS) throw new Stop();
    };

    const skipSpace = () => {
        for (;;) {
            while (i < text.length && /\s|\uFEFF/.test(text[i])) i++;
            const isLine = text.startsWith("//", i) || text[i] === "#";
            const isBlock = text.startsWith("/*", i);
            if (!isLine && !isBlock) return;
            const start = i;
            const close = isLine ? text.indexOf("\n", i) : text.indexOf("*/", i);
            i = close === -1 ? text.length : isLine ? close : close + 2;
            report("comment", start, i, "");
        }
    };

    const readString = (): string => {
        const start = i;
        const quote = text[i++];
        const closing = CLOSING[quote];
        let raw = "";
        for (;;) {
            const char = text[i];
            if (char === undefined || char === "\n") {
                // Close it before a comma or bracket that ends the line.
                const tail = /\s*[,}\]]?\s*$/.exec(text.slice(start, i))![0].length;
                const end = Math.max(start + 1, i - tail);
                report("openString", start, end, `${text.slice(start, end)}"`);
                i = end;
                return `"${raw.slice(0, Math.max(0, raw.length - tail))}"`;
            }
            if (char === closing) break;
            if (char === "\\") {
                const escape = /\\(?:["\\/bfnrt]|u[\da-fA-F]{4})/y;
                escape.lastIndex = i;
                const match = escape.exec(text)?.[0];
                if (match) {
                    raw += match;
                    i += match.length;
                } else if (text[i + 1] === "'" || text[i + 1] === closing) {
                    raw += text[i + 1];
                    if (quote === '"') report("badEscape", i, i + 2, text[i + 1]);
                    i += 2;
                } else {
                    raw += "\\\\";
                    if (quote === '"') report("badEscape", i, i + 1, "\\\\");
                    i++;
                }
                continue;
            }
            if (char < " ") {
                const escaped = JSON.stringify(char).slice(1, -1);
                if (quote === '"') report("controlCharacter", i, i + 1, escaped);
                raw += escaped;
            } else {
                raw += char === '"' ? '\\"' : char;
            }
            i++;
        }
        i++;
        if (quote !== '"') {
            report(quote === "'" ? "singleQuotes" : "curlyQuotes", start, i, `"${raw}"`);
        }
        return `"${raw}"`;
    };

    const readWord = () => {
        WORD.lastIndex = i;
        const word = WORD.exec(text)?.[0] ?? "";
        i += word.length;
        return word;
    };

    const readScalar = (): JsonNode => {
        const start = i;
        const word = readWord();
        if (word === "") {
            report("unexpected", i, i + 1);
            throw new Stop();
        }
        if (word === "true" || word === "false" || word === "null" || NUMBER.test(word)) {
            return { type: "scalar", raw: word };
        }
        if (Object.hasOwn(LITERALS, word)) {
            report("literal", start, i, LITERALS[word]);
            return { type: "scalar", raw: LITERALS[word] };
        }
        const number = Number(word.replace(/(?<=\d)_(?=\d)/g, ""));
        if (/^[-+.\d]/.test(word) && Number.isFinite(number)) {
            report("number", start, i, String(number));
            return { type: "scalar", raw: String(number) };
        }
        const raw = JSON.stringify(word);
        report("unexpected", start, i, raw);
        return { type: "scalar", raw };
    };

    const isQuote = (char: string | undefined) =>
        char !== undefined && Object.hasOwn(CLOSING, char);

    /** Reads what stands between two items; false when the list ended. */
    const readSeparator = (close: "}" | "]", open: number): boolean => {
        const previousEnd = i;
        skipSpace();
        if (text[i] === ",") {
            const comma = i++;
            skipSpace();
            while (text[i] === ",") {
                report("extraComma", i, i + 1, "");
                i++;
                skipSpace();
            }
            if (text[i] === close) {
                report("trailingComma", comma, comma + 1, "");
                i++;
                return false;
            }
            if (i >= text.length) {
                report("trailingComma", comma, comma + 1, "");
                report("openBracket", open, open + 1);
                problems.at(-1)!.fix = { start: i, end: i, text: close };
                return false;
            }
            return true;
        }
        if (text[i] === close) {
            i++;
            return false;
        }
        if (i >= text.length) {
            report("openBracket", open, open + 1);
            problems.at(-1)!.fix = { start: i, end: i, text: close };
            return false;
        }
        if (text[i] === "}" || text[i] === "]") {
            report("wrongBracket", i, i + 1, close);
            i++;
            return false;
        }
        report("missingComma", previousEnd, previousEnd, ",");
        return true;
    };

    const readValue = (depth: number): JsonNode => {
        if (depth > MAX_DEPTH) {
            report("tooDeep", i, i + 1);
            throw new Stop();
        }
        skipSpace();
        const open = i;
        const char = text[i];
        if (char === "{") {
            i++;
            const entries: { key: string; value: JsonNode }[] = [];
            skipSpace();
            if (text[i] === "}") {
                i++;
                return { type: "object", entries };
            }
            if (i >= text.length) {
                report("openBracket", open, open + 1);
                problems.at(-1)!.fix = { start: i, end: i, text: "}" };
                return { type: "object", entries };
            }
            do {
                skipSpace();
                let key: string;
                if (isQuote(text[i])) {
                    key = readString();
                } else {
                    const start = i;
                    const word = readWord();
                    if (word === "") {
                        report("unexpected", i, i + 1);
                        throw new Stop();
                    }
                    key = JSON.stringify(word);
                    report("unquotedKey", start, i, key);
                }
                const keyEnd = i;
                skipSpace();
                if (text[i] === ":") i++;
                else if (text[i] === "=") {
                    report("missingColon", i, i + 1, ":");
                    i++;
                } else report("missingColon", keyEnd, keyEnd, ":");
                skipSpace();
                if (text[i] === "," || text[i] === "}") {
                    report("missingValue", keyEnd, i, ": null");
                    entries.push({ key, value: { type: "scalar", raw: "null" } });
                } else {
                    entries.push({ key, value: readValue(depth + 1) });
                }
            } while (readSeparator("}", open));
            return { type: "object", entries };
        }
        if (char === "[") {
            i++;
            const items: JsonNode[] = [];
            skipSpace();
            if (text[i] === "]") {
                i++;
                return { type: "array", items };
            }
            if (i >= text.length) {
                report("openBracket", open, open + 1);
                problems.at(-1)!.fix = { start: i, end: i, text: "]" };
                return { type: "array", items };
            }
            do items.push(readValue(depth + 1));
            while (readSeparator("]", open));
            return { type: "array", items };
        }
        if (isQuote(char)) return { type: "scalar", raw: readString() };
        if (char === undefined) {
            report("missingValue", Math.max(0, i - 1), i);
            throw new Stop();
        }
        return readScalar();
    };

    let node: JsonNode | null = null;
    try {
        node = readValue(0);
        const end = i;
        skipSpace();
        if (i < text.length) {
            const rest = text.slice(i).trimEnd();
            report("extraText", rest === ";" ? end : i, i + rest.length, rest === ";" ? "" : undefined);
        }
    } catch (error) {
        if (!(error instanceof Stop)) throw error;
    }
    return { node, problems: problems.sort((a, b) => a.start - b.start) };
}

/** Applies every available fix, also those that show up after others. */
export function fixJson(text: string): string {
    for (let round = 0; round < 20; round++) {
        const edits = parseJson(text).problems.flatMap(({ fix }) => fix ?? []);
        if (edits.length === 0) break;
        text = applyEdits(text, edits);
    }
    return text;
}

export interface JsonPrintOptions {
    /** Empty for one line without spaces. */
    indent: string;
    sortKeys: boolean;
    /** Keep short lists of plain values on one line. */
    shortArrays: boolean;
}

const SHORT_ARRAY_LENGTH = 60;

export function printJson(node: JsonNode, options: JsonPrintOptions): string {
    const { indent, sortKeys, shortArrays } = options;
    const print = (value: JsonNode, margin: string): string => {
        if (value.type === "scalar") return value.raw;
        const isObject = value.type === "object";
        const inner = margin + indent;
        let parts: string[];
        if (value.type === "object") {
            const entries = sortKeys
                ? value.entries.toSorted((a, b) => {
                      const [x, y] = [JSON.parse(a.key), JSON.parse(b.key)];
                      return x < y ? -1 : x > y ? 1 : 0;
                  })
                : value.entries;
            parts = entries.map(
                (entry) => `${entry.key}:${indent && " "}${print(entry.value, inner)}`,
            );
        } else {
            parts = value.items.map((item) => print(item, inner));
            const isShort =
                indent !== "" &&
                shortArrays &&
                value.items.every((item) => item.type === "scalar") &&
                parts.join(", ").length <= SHORT_ARRAY_LENGTH;
            if (isShort) return `[${parts.join(", ")}]`;
        }
        const [open, close] = isObject ? "{}" : "[]";
        if (parts.length === 0) return open + close;
        return indent
            ? `${open}\n${inner}${parts.join(`,\n${inner}`)}\n${margin}${close}`
            : open + parts.join(",") + close;
    };
    return print(node, "");
}
