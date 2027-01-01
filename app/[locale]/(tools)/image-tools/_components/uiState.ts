"use client";

import { getActive, imageStore, type Scope, setActive, setTool, type Tool, updateStroke } from "@/lib/image/store";
import { TEXT_SIZE } from "@/lib/image/text";
import type { PaintStroke, PaintTool, TextStyle } from "@/lib/image/types";
import { createStore, useStore } from "@/lib/store";

export type SectionId =
    | "output"
    | "size"
    | "names"
    | "corners"
    | "background"
    | "drawing";

/** What someone came to do; the address of each image tool ends with one. */
export type Goal = "convert" | "compress" | "resize" | "rename" | "corners" | "background" | "draw";

const GOAL_SECTIONS: Record<Goal, SectionId> = {
    convert: "output",
    compress: "output",
    resize: "size",
    rename: "names",
    corners: "corners",
    background: "background",
    draw: "drawing",
};
export const isGoal = (value: string): value is Goal => value in GOAL_SECTIONS;

/** How the original and the result are compared: one at a time, or both with a line. */
export type CompareView = "before" | "after" | "line";

/** What is open or picked in the workspace; not part of the batch itself. */
interface UiState {
    section: SectionId | null;
    /** Waits here until there is an image to work on. */
    goal: Goal | null;
    cropScope: Scope;
    radiusScope: Scope;
    paintTool: PaintTool;
    paintColor: string;
    /** Stroke width as a fraction of the image width. */
    paintSize: number;
    /** The selected text, and how a new one looks. */
    textId: string | null;
    textSize: number;
    textStyle: TextStyle;
    renamingId: string | null;
    /** Space or the hint button is held: show the original. */
    peeking: boolean;
    /** The settings sheet on small screens. */
    sheetOpen: boolean;
    /** A finished image is open next to its original; the results stay. */
    reviewing: boolean;
    compareView: CompareView;
}

export const uiStore = createStore<UiState>({
    section: "output",
    goal: null,
    cropScope: "one",
    radiusScope: "selected",
    paintTool: "brush",
    paintColor: "#ff5b1f",
    paintSize: 0.012,
    textId: null,
    textSize: 0.06,
    textStyle: { font: "sans", bold: true, align: "left", look: "plain" },
    renamingId: null,
    peeking: false,
    sheetOpen: false,
    reviewing: false,
    compareView: "line",
});

export const useUi = <R>(select: (state: UiState) => R) =>
    useStore(uiStore, select);

export const PAINT_SIZE = { min: 0.002, max: 0.12, step: 0.002 };

const resize = (size: number, direction: 1 | -1, { min, max, step }: typeof PAINT_SIZE) =>
    Math.min(max, Math.max(min, size + direction * step * (size > 0.03 ? 4 : 1)));

export function resizeBrush(direction: 1 | -1) {
    const { paintTool, paintSize, textSize } = uiStore.get();
    if (paintTool === "text") setText({ size: resize(textSize, direction, TEXT_SIZE) });
    else uiStore.set({ paintSize: resize(paintSize, direction, PAINT_SIZE) });
}

/** Changes the selected text, and how the next one will look. */
export function setText({ size, color, ...style }: Partial<TextStyle> & { size?: number; color?: string }) {
    const { textId, textStyle } = uiStore.get();
    uiStore.set({
        textStyle: { ...textStyle, ...style },
        ...(size !== undefined && { textSize: size }),
        ...(color !== undefined && { paintColor: color }),
    });
    const strokes = getActive(imageStore.get())?.edits.strokes;
    if (!textId || !strokes?.some((stroke) => stroke.id === textId)) return;
    updateStroke(
        textId,
        (stroke) => ({
            ...stroke,
            size: size ?? stroke.size,
            color: color ?? stroke.color,
            text: { ...stroke.text!, ...style },
        }),
        size !== undefined ? "size" : color !== undefined ? "color" : "style",
    );
}

/** Selects a text, and shows its looks in the settings. */
export function selectText(stroke: PaintStroke) {
    openTool("draw", "text");
    uiStore.set({ textId: stroke.id });
}

/** Picks a stage tool and opens its settings. */
export function openTool(tool: Tool, paintTool?: PaintTool) {
    if (imageStore.get().entries.length === 0) return;
    setTool(tool);
    if (tool === "compare") uiStore.set({ compareView: "line" });
    if (tool === "crop") uiStore.set({ section: "size", sheetOpen: false });
    if (tool === "draw") {
        uiStore.set({ section: "drawing", sheetOpen: false, ...(paintTool && { paintTool, textId: null }) });
    }
}

/** Opens a finished image next to its original, without leaving the results. */
export function reviewResult(id: string) {
    setActive(id);
    uiStore.set({ reviewing: true });
}

/** Opens what the goal needs, now or as soon as there are images. */
export function startGoal(goal: Goal | null) {
    if (imageStore.get().entries.length === 0) {
        uiStore.set({ goal });
        return;
    }
    uiStore.set({ goal: null });
    if (goal === null) return;
    if (goal === "resize") openTool("crop");
    else if (goal === "draw") openTool("draw");
    else {
        openTool("preview");
        uiStore.set({ section: GOAL_SECTIONS[goal], sheetOpen: true });
    }
}

/** Opens a section, and the stage tool that belongs to it. */
export function toggleSection(section: SectionId) {
    const isOpen = uiStore.get().section === section;
    uiStore.set({ section: isOpen ? null : section });
    const { tool } = imageStore.get();
    if (!isOpen && section === "drawing") setTool("draw");
    else if (tool === "crop" || tool === "draw") setTool("preview");
}
