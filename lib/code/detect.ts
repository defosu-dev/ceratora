// lib/code/detect.ts
//
// Guesses which tool a pasted text belongs to.

import { parseColor } from "./color";
import { base64ToBytes, bytesToText } from "./encode";
import { parseJson } from "./json";
import { decodeJwt } from "./jwt";
import { splitPattern } from "./regex";
import { parseTime } from "./time";
import type { ToolId } from "./tools";

const SQL =
    /^\s*(?:--[^\n]*\n\s*)*(?:select\s[\s\S]*?(?:\sfrom\s|$)|insert\s+into\s|update\s+\S+\s+set\s|delete\s+from\s|(?:create|alter|drop)\s+(?:or\s+replace\s+)?(?:temp(?:orary)?\s+)?(?:table|view|index|database|schema|function)\s|with\s+(?:recursive\s+)?\w+(?:\s*\([^)]*\))?\s+as\s*\()/i;
const CSS = /(?:^|[};/\n])\s*(?:@[a-z-]+[^{};]*|[.#:*[\w][^{};]*)\{\s*(?:\/\*[\s\S]*?\*\/\s*)*(?:--)?[\w-]+\s*:[^{}]+[;}]/;
const YAML_LINE = /^\s*(?:- .*|(?:- )?["']?[\w./ -]+["']?:(?:\s.*)?|#.*|---)$/;

function isJson(text: string): boolean {
    if (!/^\s*[[{]/.test(text)) return false;
    const { node, problems } = parseJson(text);
    // A few slips are fine, but code in braces has many.
    const unfixable = problems.filter((problem) => !problem.fix).length;
    const empty = node?.type === "object" ? node.entries.length === 0 : node?.type === "array" && node.items.length === 0;
    return node !== null && unfixable === 0 && !(empty && problems.length > 0);
}

function isYaml(text: string): boolean {
    const lines = text.split("\n").filter((line) => line.trim() !== "");
    const matching = lines.filter((line) => YAML_LINE.test(line)).length;
    const hasKey = lines.some((line) => /^\s*(?:- )?["']?[\w./-]+["']?:(?:\s|$)/.test(line));
    return lines.length > 1 && hasKey && matching / lines.length > 0.8;
}

function isBase64(text: string): boolean {
    if (/^\s*data:[\w/+.-]*;base64,/i.test(text)) return true;
    const clean = text.replace(/\s+/g, "");
    if (clean.length < 8 || clean.length % 4 !== 0 || !/^[\w+/-]+={0,2}$/.test(clean)) return false;
    const isPlainWord = /^[a-z]+$|^[A-Z][a-z]+$|^\d+$|^[\da-f]+$/.test(clean);
    const bytes = isPlainWord ? null : base64ToBytes(clean);
    return bytes !== null && (bytesToText(bytes) !== null || clean.length >= 64);
}

/** The tool for the text, or null when nothing fits well. */
export function detectTool(text: string): ToolId | null {
    const trimmed = text.trim();
    if (trimmed === "") return null;
    const isLine = !trimmed.includes("\n");
    if (typeof decodeJwt(trimmed) === "object") return "jwt";
    if (/^(?:<\?xml[\s\S]*?\?>\s*|<!--[\s\S]*?-->\s*|<!DOCTYPE[^>]*>\s*)*<svg[\s>]/i.test(trimmed)) return "svg";
    if (isLine && trimmed.length < 80) {
        if (/^[#a-z]/i.test(trimmed) && (/^#|\(/.test(trimmed) || /^[a-z]+$/.test(trimmed)) && parseColor(trimmed)) return "color";
        if (/^\d{9,19}$/.test(trimmed) || (/^\d{1,4}[-./]\d{1,2}[-./]\d{2,4}\b/.test(trimmed) && parseTime(trimmed))) return "timestamp";
    }
    if (isLine && splitPattern(trimmed) && !/^\/[\w/-]*\/$/.test(trimmed)) return "regex";
    if (isJson(trimmed)) return "json";
    if (SQL.test(trimmed)) return "sql";
    if (isLine && (/^[a-z][a-z\d+.-]*:\/\/\S+$/i.test(trimmed) || /%[\da-f]{2}/i.test(trimmed))) return "url";
    if (CSS.test(trimmed) && !/=>|\bfunction\b|\bconst\b/.test(trimmed)) return "css";
    if (isBase64(trimmed)) return "base64";
    if (isYaml(trimmed)) return "yaml";
    if (isLine && trimmed.length <= 200) return "case";
    return null;
}

const FILE_TOOLS: Record<string, ToolId> = {
    json: "json", map: "json", webmanifest: "json", css: "css", yaml: "yaml", yml: "yaml",
    sql: "sql", svg: "svg", jwt: "jwt", pem: "base64",
};

export const getFileTool = (name: string): ToolId | null =>
    FILE_TOOLS[name.split(".").pop()!.toLowerCase()] ?? null;
