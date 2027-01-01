// lib/image/geometry.ts

import type { CropHandle, CropRect } from "./types";
import type { Size } from "./resize";

const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

/** Output size inside the given bounds. Never enlarges. */
export function fitWithin(
    size: Size,
    maxWidth?: number | null,
    maxHeight?: number | null,
): Size {
    const scale = Math.min(
        1,
        maxWidth ? maxWidth / size.width : 1,
        maxHeight ? maxHeight / size.height : 1,
    );
    return {
        width: Math.max(1, Math.round(size.width * scale)),
        height: Math.max(1, Math.round(size.height * scale)),
    };
}

export const CropUtils = {
    FULL: { x: 0, y: 0, width: 1, height: 1 } as CropRect,

    isFull(crop?: CropRect | null): boolean {
        if (!crop) return true;
        const eps = 0.0005;
        return (
            crop.x < eps &&
            crop.y < eps &&
            crop.width > 1 - eps &&
            crop.height > 1 - eps
        );
    },

    /** Crop area in source pixels. */
    getArea(
        width: number,
        height: number,
        crop?: CropRect | null,
    ): { x: number; y: number; width: number; height: number } {
        if (!crop || this.isFull(crop)) return { x: 0, y: 0, width, height };
        const x = clamp(Math.round(crop.x * width), 0, width - 1);
        const y = clamp(Math.round(crop.y * height), 0, height - 1);
        return {
            x,
            y,
            width: clamp(Math.round(crop.width * width), 1, width - x),
            height: clamp(Math.round(crop.height * height), 1, height - y),
        };
    },

    /**
     * Converts a pixel aspect ratio (width / height) into the ratio of
     * fractional crop sizes for an image of the given size.
     */
    toFractionRatio(ratio: number, width: number, height: number): number {
        return (ratio * height) / width;
    },

    /** Largest centered crop with the given pixel aspect ratio. */
    fitAspect(ratio: number, width: number, height: number): CropRect {
        const r = this.toFractionRatio(ratio, width, height);
        const w = r >= 1 ? 1 : r;
        const h = r >= 1 ? 1 / r : 1;
        return { x: (1 - w) / 2, y: (1 - h) / 2, width: w, height: h };
    },

    /**
     * The same crop for an image of another size: keeps the shape, and as far
     * as possible the position and how much of the image it covers.
     */
    transfer(crop: CropRect, from: Size, to: Size): CropRect {
        const ratio =
            (crop.width * from.width) / (crop.height * from.height);
        const coverage =
            crop.width / this.fitAspect(ratio, from.width, from.height).width;
        const fit = this.fitAspect(ratio, to.width, to.height);
        const width = fit.width * Math.min(1, coverage);
        const height = fit.height * Math.min(1, coverage);
        return {
            x: clamp(crop.x + crop.width / 2 - width / 2, 0, 1 - width),
            y: clamp(crop.y + crop.height / 2 - height / 2, 0, 1 - height),
            width,
            height,
        };
    },

    move(start: CropRect, dx: number, dy: number): CropRect {
        return {
            ...start,
            x: clamp(start.x + dx, 0, 1 - start.width),
            y: clamp(start.y + dy, 0, 1 - start.height),
        };
    },

    /**
     * Drags one edge or corner of the crop by (dx, dy) fractions.
     * `ratio` is a fractional ratio from toFractionRatio, or null for free.
     */
    resize(
        start: CropRect,
        handle: CropHandle,
        dx: number,
        dy: number,
        ratio: number | null,
        minWidth = 0.02,
        minHeight = 0.02,
    ): CropRect {
        const moveW = handle.includes("w");
        const moveE = handle.includes("e");
        const moveN = handle.includes("n");
        const moveS = handle.includes("s");

        let left = start.x;
        let top = start.y;
        let right = start.x + start.width;
        let bottom = start.y + start.height;

        if (moveW) left = clamp(left + dx, 0, right - minWidth);
        if (moveE) right = clamp(right + dx, left + minWidth, 1);
        if (moveN) top = clamp(top + dy, 0, bottom - minHeight);
        if (moveS) bottom = clamp(bottom + dy, top + minHeight, 1);

        if (!ratio) {
            return {
                x: left,
                y: top,
                width: right - left,
                height: bottom - top,
            };
        }

        // Aspect locked: keep the opposite edge (or the center) in place.
        let width = right - left;
        let height = bottom - top;
        const horizontal = moveW || moveE;
        const vertical = moveN || moveS;

        if (horizontal && !vertical) height = width / ratio;
        else if (vertical && !horizontal) width = height * ratio;
        else if (width / ratio > height) height = width / ratio;
        else width = height * ratio;

        const startRight = start.x + start.width;
        const startBottom = start.y + start.height;
        const centerX = start.x + start.width / 2;
        const centerY = start.y + start.height / 2;

        const maxWidth = moveW
            ? startRight
            : moveE
              ? 1 - start.x
              : 2 * Math.min(centerX, 1 - centerX);
        const maxHeight = moveN
            ? startBottom
            : moveS
              ? 1 - start.y
              : 2 * Math.min(centerY, 1 - centerY);

        if (width < minWidth) {
            width = minWidth;
            height = width / ratio;
        }
        if (height < minHeight) {
            height = minHeight;
            width = height * ratio;
        }
        if (width > maxWidth) {
            width = maxWidth;
            height = width / ratio;
        }
        if (height > maxHeight) {
            height = maxHeight;
            width = height * ratio;
        }

        const x = moveW
            ? startRight - width
            : moveE
              ? start.x
              : centerX - width / 2;
        const y = moveN
            ? startBottom - height
            : moveS
              ? start.y
              : centerY - height / 2;

        return { x, y, width, height };
    },
};

/** The longer side, in tens of pixels, at which a file that is too big should fit. */
export function getFittingSide(image: { width: number; height: number; blob: Blob }, maxBytes: number): number {
    // Files shrink a little faster than their area, so this rarely needs a second try.
    const scale = Math.min(1, (maxBytes / image.blob.size) ** 0.45);
    return Math.max(10, Math.floor((Math.max(image.width, image.height) * scale) / 10) * 10);
}
