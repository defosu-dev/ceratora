import { getFormat, removeMetadata } from "@/lib/image/original";
import { describe, expect, it } from "vitest";

const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));
const has = (bytes: Uint8Array, text: string) => String.fromCharCode(...bytes).includes(text);
const segment = (marker: number, body: number[]) => [0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 255, ...body];
/** A big-endian TIFF block with an orientation and a note. */
const tiff = (orientation: number) => [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0, ...ascii("GPS 41.7")];

describe("removeMetadata", () => {
    const jpeg = (orientation: number) =>
        new Uint8Array([
            0xff, 0xd8,
            ...segment(0xe1, [...ascii("Exif"), 0, 0, ...tiff(orientation)]),
            ...segment(0xe2, ascii("ICC_PROFILE\0profile")),
            ...segment(0xfe, ascii("a comment")),
            ...segment(0xda, [1, 2]), 7, 0xff, 0, 8, 0xff, 0xd0, 9, 0xff, 0xd9,
            ...ascii("trailing"),
        ]);

    it("keeps the picture and colours of a JPEG and drops the place", () => {
        const clean = removeMetadata(jpeg(1))!;
        expect(getFormat(clean)).toBe("jpeg");
        expect(has(clean, "ICC_PROFILE")).toBe(true);
        for (const text of ["GPS", "Exif", "a comment", "trailing"]) expect(has(clean, text)).toBe(false);
        expect([...clean.slice(-9)]).toEqual([7, 0xff, 0, 8, 0xff, 0xd0, 9, 0xff, 0xd9]);
    });

    it("keeps the way up of a turned photo", () => {
        const clean = removeMetadata(jpeg(6))!;
        expect(has(clean, "Exif")).toBe(true);
        expect(has(clean, "GPS")).toBe(false);
        // The segment says its own length, and cleaning it again changes nothing.
        expect([...removeMetadata(clean)!]).toEqual([...clean]);
    });

    it("drops notes from a PNG", () => {
        const chunk = (type: string, body: number[]) => [0, 0, 0, body.length, ...ascii(type), ...body, 0, 0, 0, 0];
        const head = [0x89, ...ascii("PNG\r\n\x1a\n")];
        const png = new Uint8Array([...head, ...chunk("IHDR", [1]), ...chunk("tEXt", ascii("author")), ...chunk("IEND", [])]);
        expect([...removeMetadata(png)!]).toEqual([...head, ...chunk("IHDR", [1]), ...chunk("IEND", [])]);
    });

    it("drops notes from a WebP and corrects its header", () => {
        const chunk = (type: string, body: number[]) => [...ascii(type), body.length, 0, 0, 0, ...body, ...(body.length % 2 ? [0] : [])];
        const body = [...chunk("VP8X", [0x0c, 0, 0, 0, 0, 0, 0, 0, 0, 0]), ...chunk("VP8 ", [1, 2, 3]), ...chunk("EXIF", tiff(1)), ...chunk("XMP ", ascii("me"))];
        const clean = removeMetadata(new Uint8Array([...ascii("RIFF"), body.length + 4, 0, 0, 0, ...ascii("WEBP"), ...body]))!;
        expect(has(clean, "GPS") || has(clean, "XMP")).toBe(false);
        expect(clean[4]).toBe(clean.length - 8);
        expect(clean[20]).toBe(0);
    });

    it("gives up on a file it can't follow", () => {
        expect(removeMetadata(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0xff, 0xff, 1]))).toBeNull();
        expect(removeMetadata(new Uint8Array(ascii("GIF89a")))).toBeNull();
    });
});
