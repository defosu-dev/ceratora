// lib/code/jwt.ts

import { base64ToBytes, bytesToText } from "./encode";

export interface Jwt {
    /** The token without "Bearer " and spaces. */
    token: string;
    parts: string[];
    header: Record<string, unknown>;
    payload: Record<string, unknown>;
    headerText: string;
    payloadText: string;
    algorithm: string;
}

const readPart = (part: string) => {
    const bytes = base64ToBytes(part);
    const text = bytes && bytesToText(bytes);
    if (!text) return null;
    try {
        const value: unknown = JSON.parse(text);
        return value && typeof value === "object" && !Array.isArray(value)
            ? { text, value: value as Record<string, unknown> }
            : null;
    } catch {
        return null;
    }
};

/** The part that can't be read, when the token is broken. */
export type JwtError = "shape" | "header" | "payload" | "encrypted";

export function decodeJwt(input: string): Jwt | JwtError {
    const token = input.replace(/^\s*(authorization:\s*)?(bearer\s+)?/i, "").replace(/\s+/g, "");
    const parts = token.split(".");
    if (parts.length === 5) return "encrypted";
    if (parts.length !== 3) return "shape";
    const header = readPart(parts[0]);
    if (!header) return "header";
    const payload = readPart(parts[1]);
    if (!payload) return "payload";
    return {
        token,
        parts,
        header: header.value,
        payload: payload.value,
        headerText: header.text,
        payloadText: payload.text,
        algorithm: String(header.value.alg ?? "none"),
    };
}

/** A time claim in milliseconds. */
export const getTimeClaim = (jwt: Jwt, name: "iat" | "exp" | "nbf") => {
    const value = Number(jwt.payload[name] ?? NaN);
    return Number.isFinite(value) ? value * 1000 : null;
};

export type JwtState = "expired" | "early" | "active" | "endless";

export function getJwtState(jwt: Jwt, now: number): JwtState {
    const expires = getTimeClaim(jwt, "exp");
    const starts = getTimeClaim(jwt, "nbf");
    if (expires !== null && expires <= now) return "expired";
    if (starts !== null && starts > now) return "early";
    return expires === null ? "endless" : "active";
}

export type VerifyResult = "valid" | "invalid" | "badKey" | "unsupported";

const CURVES: Record<string, string> = { "256": "P-256", "384": "P-384", "512": "P-521" };

function getAlgorithm(name: string) {
    const match = /^(HS|RS|PS|ES)(256|384|512)$/.exec(name);
    if (!match) return name === "EdDSA" ? { import: { name: "Ed25519" }, verify: { name: "Ed25519" } } : null;
    const hash = `SHA-${match[2]}`;
    switch (match[1]) {
        case "HS":
            return { import: { name: "HMAC", hash }, verify: { name: "HMAC" } };
        case "RS":
            return { import: { name: "RSASSA-PKCS1-v1_5", hash }, verify: { name: "RSASSA-PKCS1-v1_5" } };
        case "PS":
            return { import: { name: "RSA-PSS", hash }, verify: { name: "RSA-PSS", saltLength: Number(match[2]) / 8 } };
        default:
            return { import: { name: "ECDSA", namedCurve: CURVES[match[2]] }, verify: { name: "ECDSA", hash } };
    }
}

/** `key` is a shared secret, or a public key as PEM or JWK. */
export async function verifyJwt(
    jwt: Jwt,
    key: string,
    options: { base64Secret: boolean },
): Promise<VerifyResult> {
    const algorithm = getAlgorithm(jwt.algorithm);
    if (!algorithm) return "unsupported";
    const signature = base64ToBytes(jwt.parts[2]);
    if (!signature) return "invalid";
    let cryptoKey: CryptoKey;
    try {
        if (algorithm.import.name === "HMAC") {
            const secret = options.base64Secret ? base64ToBytes(key) : new TextEncoder().encode(key);
            if (!secret) return "badKey";
            cryptoKey = await crypto.subtle.importKey("raw", secret, algorithm.import, false, ["verify"]);
        } else if (key.trim().startsWith("{")) {
            const { kty, n, e, crv, x, y } = JSON.parse(key) as JsonWebKey;
            cryptoKey = await crypto.subtle.importKey("jwk", { kty, n, e, crv, x, y }, algorithm.import, false, ["verify"]);
        } else {
            const body = /-----BEGIN PUBLIC KEY-----([\s\S]+?)-----END PUBLIC KEY-----/.exec(key)?.[1];
            const bytes = body && base64ToBytes(body);
            if (!bytes) return "badKey";
            cryptoKey = await crypto.subtle.importKey("spki", bytes, algorithm.import, false, ["verify"]);
        }
    } catch {
        return "badKey";
    }
    const data = new TextEncoder().encode(`${jwt.parts[0]}.${jwt.parts[1]}`);
    return (await crypto.subtle.verify(algorithm.verify, cryptoKey, signature, data))
        ? "valid"
        : "invalid";
}
