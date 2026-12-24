"use client";

import { imageStore, type Scope, setTool, type Tool } from "@/lib/image/store";
import type { PaintTool } from "@/lib/image/types";
import { createStore, useStore } from "@/lib/store";

export type SectionId =
    | "output"
    | "size"
    | "names"
    | "corners"
    | "background"
    | "drawing";

/** What is open or picked in the workspace; not part of the batch itself. */
interface UiState {
    section: SectionId | null;
    cropScope: Scope;
    radiusScope: Scope;
    paintTool: PaintTool;
    paintColor: string;
    /** Stroke width as a fraction of the image width. */
    paintSize: number;
    renamingId: string | null;
    /** Space or the hint button is held: show the original. */
    peeking: boolean;
    /** The settings sheet on small screens. */
    sheetOpen: boolean;
}

export const uiStore = createStore<UiState>({
    section: "output",
    cropScope: "one",
    radiusScope: "selected",
    paintTool: "brush",
    paintColor: "#ff5b1f",
    paintSize: 0.012,
    renamingId: null,
    peeking: false,
    sheetOpen: false,
});

export const useUi = <R>(select: (state: UiState) => R) =>
    useStore(uiStore, select);

export const PAINT_SIZE = { min: 0.002, max: 0.12, step: 0.002 };

export const resizeBrush = (direction: 1 | -1) =>
    uiStore.set(({ paintSize }) => ({
        paintSize: Math.min(
            PAINT_SIZE.max,
            Math.max(
                PAINT_SIZE.min,
                paintSize + direction * PAINT_SIZE.step * (paintSize > 0.03 ? 4 : 1),
            ),
        ),
    }));

/** Picks a stage tool and opens its settings. */
export function openTool(tool: Tool, paintTool?: PaintTool) {
    if (imageStore.get().entries.length === 0) return;
    setTool(tool);
    if (tool === "crop") uiStore.set({ section: "size", sheetOpen: false });
    if (tool === "draw") {
        uiStore.set({ section: "drawing", sheetOpen: false, ...(paintTool && { paintTool }) });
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
