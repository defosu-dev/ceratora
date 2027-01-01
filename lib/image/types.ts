// lib/image/types.ts

export type ImageFormat = "webp" | "avif" | "png" | "jpeg";

/** Crop area as fractions (0–1) of the source image size. */
export interface CropRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export type CropHandle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

export type PaintTool = "brush" | "eraser" | "line" | "text";

export type TextFont = "sans" | "serif" | "mono";

export interface TextStyle {
    font: TextFont;
    bold: boolean;
    align: "left" | "center" | "right";
    /** A plate or an outline keeps text readable on any photo. */
    look: "plain" | "outline" | "plate";
}

/** A stroke or a text; points and size are fractions of the source image. */
export interface PaintStroke {
    id: string;
    tool: PaintTool;
    /** Ignored by the eraser. */
    color: string;
    /** Line width, or font size, as a fraction of the image width. */
    size: number;
    points: [number, number][];
    /** Only for the "text" tool. */
    text?: TextStyle & { value: string };
    hidden?: boolean;
}

export type BackgroundFill =
    | { kind: "transparent" }
    | { kind: "color"; color: string }
    | { kind: "blur" };

export interface BackgroundEdit {
    removed: boolean;
    /** How far the cut-out's edge fades, in source pixels. */
    softness: number;
    fill: BackgroundFill;
}

/** Everything that changes the pixels of one image. */
export interface RenderOptions {
    crop: CropRect | null;
    cornerRadius: number;
    strokes: PaintStroke[];
    background: BackgroundEdit;
    maxWidth: number | null;
    maxHeight: number | null;
    /** Colour under transparent areas, for formats without transparency. */
    matte: string | null;
}

export interface EncodeOptions {
    format: ImageFormat;
    /** 1–100. For PNG, 100 is lossless and less means fewer colours. */
    quality: number;
    /** Look for the best quality that fits. Overrides `quality`. */
    maxBytes: number | null;
    /** Pack PNG tighter, without a loss but slower. */
    squeeze: boolean;
}

export interface EncodedImage {
    blob: Blob;
    width: number;
    height: number;
    format: ImageFormat;
    /** The quality used; 100 for lossless PNG. */
    quality: number;
    /** The file is larger than `maxBytes` even at the lowest quality. */
    missedTarget: boolean;
    /**
     * What kept the file from getting heavier than the original: its own
     * bytes were kept, or the quality is lower than asked.
     */
    adjusted: "kept" | "lowered" | null;
}

export type EncodeStage = "read" | "resize" | "compress";

export type WorkerRequest = {
    id: number;
    source: Blob;
    /** The user's file, to compare sizes with. null for an SVG. */
    original: Blob | null;
    /** The source with its background made transparent. */
    cutout: Blob | null;
    /** Same key: the same source and render options. */
    renderKey: string;
    render: RenderOptions;
    encode: EncodeOptions;
};

export type WorkerResponse =
    | { type: "progress"; id: number; stage: EncodeStage; quality?: number }
    | { type: "done"; id: number; result: EncodedImage }
    | { type: "error"; id: number; message: string };
