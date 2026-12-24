// lib/code/pending.ts
//
// What was opened outside a tool and waits for it: a picture for the favicon
// tool, or a text that no tool was found for. Files can't be saved with texts.

import { createStore } from "../store";
import { detectTool, getFileTool } from "./detect";
import { openText } from "./store";
import type { ToolId } from "./tools";

export interface WaitingText {
    text: string;
    fileName?: string;
    /** The likely tool. */
    tool: ToolId | null;
}

export const pendingStore = createStore<{ favicon: File | null; text: WaitingText | null }>({
    favicon: null,
    text: null,
});

export const setFaviconFile = (file: File | null) => pendingStore.set({ favicon: file });
export const setWaiting = (text: WaitingText | null) => pendingStore.set({ text });

/** Puts a text into a tool, in the field where it belongs. */
export function openInTool(tool: ToolId, text: string, fileName?: string) {
    const field = tool === "diff" ? "before" : tool === "regex" ? "text" : "input";
    openText(tool, { [field]: text }, fileName);
}

/**
 * Finds the tool for a text and puts the text there. Without a tool, or when
 * `ask` is set, the text waits on the smart paste page. Returns the page.
 */
export function openAnyText(text: string, fileName?: string, ask = false): string {
    const tool = (fileName && getFileTool(fileName)) || detectTool(text);
    if (tool === "regex") {
        // A pattern goes to its own field.
        openText("regex", { pattern: text.trim() });
    } else if (tool && !ask) {
        openInTool(tool, text, fileName);
    } else {
        setWaiting({ text, fileName, tool });
        return "/code-tools";
    }
    return `/code-tools/${tool}`;
}
