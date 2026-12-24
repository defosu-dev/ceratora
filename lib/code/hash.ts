// lib/code/hash.ts

import { hmac } from "@noble/hashes/hmac.js";
import { md5, sha1 } from "@noble/hashes/legacy.js";
import { sha256, sha384, sha512 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";
import { bytesToBase64 } from "./encode";

export const HASHES = {
    "MD5": md5,
    "SHA-1": sha1,
    "SHA-256": sha256,
    "SHA-384": sha384,
    "SHA-512": sha512,
};
export type HashName = keyof typeof HASHES;
export const HASH_NAMES = Object.keys(HASHES) as HashName[];

export function getHash(
    name: HashName,
    data: Uint8Array,
    options: { secret: string; output: "hex" | "HEX" | "base64" },
): string {
    const bytes = options.secret
        ? hmac(HASHES[name], new TextEncoder().encode(options.secret), data)
        : HASHES[name](data);
    if (options.output === "base64") return bytesToBase64(bytes);
    const hex = bytesToHex(bytes);
    return options.output === "HEX" ? hex.toUpperCase() : hex;
}

/** Compares hashes in any case, with or without a file name after them. */
export const isSameHash = (expected: string, actual: string) =>
    expected.trim().split(/\s+/)[0].toLowerCase() === actual.toLowerCase();
