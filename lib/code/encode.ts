// lib/code/encode.ts

const CHUNK = 0x8000;

export function bytesToBase64(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i += CHUNK) {
        binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
    }
    return btoa(binary);
}

/** Also reads the URL-safe alphabet, spaces and missing padding. */
export function base64ToBytes(text: string): Uint8Array<ArrayBuffer> | null {
    const clean = text
        .replace(/\s+/g, "")
        .replace(/-/g, "+")
        .replace(/_/g, "/")
        .replace(/=+$/, "");
    if (!/^[A-Za-z0-9+/]*$/.test(clean) || clean.length % 4 === 1) return null;
    try {
        return Uint8Array.from(atob(clean), (char) => char.charCodeAt(0));
    } catch {
        return null;
    }
}

/** The text in the bytes, or null when they aren't UTF-8 text. */
export function bytesToText(bytes: Uint8Array): string | null {
    try {
        const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        // eslint-disable-next-line no-control-regex
        return /[\x00-\x08\x0E-\x1A\x1C-\x1F]/.test(text) ? null : text;
    } catch {
        return null;
    }
}

export function splitDataUri(text: string) {
    const match = /^\s*data:([^,;]*)((?:;[^,;]*)*),([\s\S]*)$/i.exec(text);
    if (!match) return null;
    return {
        type: match[1] || "text/plain",
        isBase64: /;base64$/i.test(match[2]),
        data: match[3],
    };
}

const SIGNATURES: [prefix: number[], type: string, extension: string][] = [
    [[0x89, 0x50, 0x4e, 0x47], "image/png", "png"],
    [[0xff, 0xd8, 0xff], "image/jpeg", "jpg"],
    [[0x47, 0x49, 0x46, 0x38], "image/gif", "gif"],
    [[0x52, 0x49, 0x46, 0x46], "image/webp", "webp"],
    [[0x25, 0x50, 0x44, 0x46], "application/pdf", "pdf"],
    [[0x50, 0x4b, 0x03, 0x04], "application/zip", "zip"],
    [[0x1f, 0x8b], "application/gzip", "gz"],
    [[0x00, 0x00, 0x01, 0x00], "image/x-icon", "ico"],
];

/** Guesses a file type from its first bytes. */
export function detectFileType(bytes: Uint8Array) {
    const found = SIGNATURES.find(([prefix]) =>
        prefix.every((byte, i) => bytes[i] === byte),
    );
    return found
        ? { type: found[1], extension: found[2] }
        : { type: "application/octet-stream", extension: "bin" };
}

export const wrapLines = (text: string, width: number) =>
    text.replace(new RegExp(`(.{${width}})(?=.)`, "g"), "$1\n");

export type UrlScope = "component" | "address" | "form";

export function encodeUrl(text: string, scope: UrlScope): string {
    // A lone half of a surrogate pair can't be encoded.
    const clean = text.toWellFormed();
    if (scope === "address") return encodeURI(clean);
    const encoded = encodeURIComponent(clean).replace(
        /[!'()*]/g,
        (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
    );
    return scope === "form" ? encoded.replace(/%20/g, "+") : encoded;
}

/** Decodes what can be decoded; `broken` counts the parts left as they are. */
export function decodeUrl(text: string, scope: UrlScope) {
    let broken = 0;
    const source = scope === "form" ? text.replace(/\+/g, " ") : text;
    const decoded = source.replace(/(?:%[\da-f]{2})+/gi, (part) => {
        try {
            return decodeURIComponent(part);
        } catch {
            broken++;
            return part;
        }
    });
    broken += (decoded === source ? source : text).match(/%(?![\da-f]{2})/gi)?.length ?? 0;
    return { text: decoded, broken };
}

export interface UrlParts {
    origin: string;
    path: string;
    hash: string;
    params: { key: string; value: string }[];
}

export function parseUrl(text: string): UrlParts | null {
    const trimmed = text.trim();
    if (!/^[a-z][a-z\d+.-]*:\/\//i.test(trimmed) || /\s/.test(trimmed)) return null;
    try {
        const url = new URL(trimmed);
        const origin = `${url.protocol}//${url.username ? `${url.username}@` : ""}${url.host}`;
        const decode = (part: string) => decodeUrl(part, "component").text;
        return {
            origin,
            path: decode(url.pathname),
            hash: decode(url.hash.slice(1)),
            params: [...url.searchParams].map(([key, value]) => ({ key, value })),
        };
    } catch {
        return null;
    }
}
