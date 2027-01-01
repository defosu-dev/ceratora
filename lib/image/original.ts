// lib/image/original.ts
//
// A photo that is already well compressed only gets heavier when it is saved
// again. Then its own bytes are the better result: no quality is lost. What
// saving again would have dropped, such as the place where a photo was taken,
// is removed here without touching the picture.

import type { ImageFormat } from "./types";

type Bytes = Uint8Array<ArrayBuffer>;

const text = (bytes: Bytes, start: number, length: number) => String.fromCharCode(...bytes.subarray(start, start + length));
const view = (bytes: Bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

export function getFormat(bytes: Bytes): ImageFormat | null {
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
    if (text(bytes, 0, 8) === "\x89PNG\r\n\x1a\n") return "png";
    if (text(bytes, 0, 4) === "RIFF" && text(bytes, 8, 4) === "WEBP") return "webp";
    return null;
}

/** The way up of a photo, 1 to 8, from a TIFF block. */
function getOrientation(tiff: Bytes): number {
    try {
        const data = view(tiff);
        const little = data.getUint16(0) === 0x4949;
        const start = data.getUint32(4, little);
        const count = data.getUint16(start, little);
        for (let i = 0; i < count; i++) {
            const entry = start + 2 + i * 12;
            if (data.getUint16(entry, little) === 0x0112) return data.getUint16(entry + 8, little);
        }
    } catch {
        // A broken block says nothing.
    }
    return 1;
}

/** An Exif segment that holds only the way up of the photo. */
const getExifSegment = (orientation: number) =>
    new Uint8Array([
        0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, // "Exif"
        0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1,
        0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0,
        0, 0, 0, 0,
    ]);

function cleanJpeg(bytes: Bytes): Bytes[] | null {
    const data = view(bytes);
    const parts: Bytes[] = [bytes.subarray(0, 2)];
    let i = 2;
    while (i + 4 <= bytes.length) {
        if (bytes[i] !== 0xff) return null;
        const marker = bytes[i + 1];
        if (marker === 0xff) {
            i++;
            continue;
        }
        if (marker === 0xd9) break;
        let end = i + 2 + data.getUint16(i + 2);
        if (end > bytes.length) return null;
        const isApp = marker >= 0xe0 && marker <= 0xef;
        // Kept: JFIF, the colour profile and Adobe's note about colours.
        const isNeeded = marker === 0xe0 || marker === 0xee || (marker === 0xe2 && text(bytes, i + 4, 11) === "ICC_PROFILE");
        if (marker === 0xe1 && text(bytes, i + 4, 6) === "Exif\0\0") {
            const orientation = getOrientation(bytes.subarray(i + 10, end));
            if (orientation > 1 && orientation <= 8) parts.push(getExifSegment(orientation));
        }
        if (marker === 0xda) {
            // The picture itself runs to the next real marker.
            while (end + 1 < bytes.length && !(bytes[end] === 0xff && bytes[end + 1] !== 0 && bytes[end + 1] !== 0xff && (bytes[end + 1] & 0xf8) !== 0xd0)) end++;
        }
        if ((!isApp || isNeeded) && marker !== 0xfe) parts.push(bytes.subarray(i, end));
        i = end;
    }
    parts.push(new Uint8Array([0xff, 0xd9]));
    return parts;
}

const PNG_NOTES = ["tEXt", "zTXt", "iTXt", "tIME", "eXIf"];

function cleanPng(bytes: Bytes): Bytes[] | null {
    const data = view(bytes);
    const parts: Bytes[] = [bytes.subarray(0, 8)];
    for (let i = 8; i + 12 <= bytes.length; ) {
        const end = i + 12 + data.getUint32(i);
        if (end > bytes.length) return null;
        const type = text(bytes, i + 4, 4);
        if (type === "eXIf" && getOrientation(bytes.subarray(i + 8, end - 4)) > 1) return null;
        if (!PNG_NOTES.includes(type)) parts.push(bytes.subarray(i, end));
        if (type === "IEND") return parts;
        i = end;
    }
    return null;
}

function cleanWebp(bytes: Bytes): Bytes[] | null {
    const data = view(bytes);
    const header = bytes.slice(0, 12);
    const parts: Bytes[] = [header];
    for (let i = 12; i + 8 <= bytes.length; ) {
        const size = data.getUint32(i + 4, true);
        const end = i + 8 + size + (size % 2);
        if (i + 8 + size > bytes.length) return null;
        const type = text(bytes, i, 4);
        if (type === "EXIF") {
            const start = text(bytes, i + 8, 4) === "Exif" ? i + 14 : i + 8;
            if (getOrientation(bytes.subarray(start, end)) > 1) return null;
        } else if (type === "VP8X") {
            const chunk = bytes.slice(i, end);
            // No Exif and no XMP any more.
            chunk[8] &= ~0x0c;
            parts.push(chunk);
        } else if (type !== "XMP ") {
            parts.push(bytes.subarray(i, end));
        }
        i = end;
    }
    view(header).setUint32(4, parts.reduce((sum, part) => sum + part.length, 0) - 8, true);
    return parts;
}

/** The same picture without notes about the camera, place and author. */
export function removeMetadata(bytes: Bytes): Bytes | null {
    const format = getFormat(bytes);
    const parts = format === "jpeg" ? cleanJpeg(bytes) : format === "png" ? cleanPng(bytes) : format === "webp" ? cleanWebp(bytes) : null;
    if (!parts) return null;
    const result = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
    let offset = 0;
    for (const part of parts) {
        result.set(part, offset);
        offset += part.length;
    }
    return result;
}
