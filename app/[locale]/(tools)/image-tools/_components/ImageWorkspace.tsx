"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { imageMessages } from "@/lib/i18n/image";
import { getTransferFiles } from "@/lib/image/clipboard";
import { ACCEPT, readTransfer, toIncoming } from "@/lib/image/import";
import {
    cancelBatch,
    imageStore,
    loadSettings,
    processBatch,
    redoStroke,
    selectAll,
    undoStroke,
    useImageStore,
} from "@/lib/image/store";
import { takeSharedFiles } from "@/lib/image/shared";
import { cn } from "@/lib/utils";
import { type DragEvent, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useAddFiles } from "../_hooks/useAddFiles";
import { ProcessingPanel, ResultsPanel, ResultsView } from "./BatchViews";
import { EmptyState } from "./EmptyState";
import { FileTray } from "./FileTray";
import { SettingsPanel } from "./SettingsPanel";
import { Stage } from "./Stage";
import { SummaryBar } from "./SummaryBar";
import { isGoal, openTool, resizeBrush, startGoal, uiStore, useUi } from "./uiState";

interface LaunchParams {
    targetURL?: string;
    files?: FileSystemFileHandle[];
}
type LaunchWindow = Window & {
    launchQueue?: { setConsumer(consumer: (params: LaunchParams) => void): void };
};

/** Typing, or a control that uses the pressed key itself. */
const isEditing = (target: EventTarget | null) =>
    target instanceof Element &&
    target.closest("input, textarea, select, [contenteditable], [role=menu], [role=listbox]") !== null;

/** Shows the original while Space is held. */
function peek(e: KeyboardEvent) {
    // On a button, Space has to press it.
    if (e.target instanceof Element && e.target.closest("button, a, [role=slider]")) return;
    e.preventDefault();
    uiStore.set({ peeking: true });
}

/** Shortcuts match the physical key, so they work in any keyboard layout. */
function useShortcuts() {
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (isEditing(e.target)) return;
            const { phase, tool, entries } = imageStore.get();
            if (phase === "processing") {
                if (e.key === "Escape") cancelBatch();
                return;
            }
            if (phase === "results" && uiStore.get().reviewing) {
                if (e.key === "Escape") uiStore.set({ reviewing: false });
                if (e.code === "Space") peek(e);
                return;
            }
            if (phase !== "edit" || entries.length === 0) return;

            if (e.ctrlKey || e.metaKey) {
                if (e.altKey) return;
                const isRedo = e.code === "KeyY" || (e.code === "KeyZ" && e.shiftKey);
                if (e.code === "KeyA") selectAll();
                else if (tool === "draw" && isRedo) redoStroke();
                else if (tool === "draw" && e.code === "KeyZ") undoStroke();
                else return;
                e.preventDefault();
                return;
            }
            if (e.altKey) return;
            switch (e.code) {
                case "KeyV":
                    return openTool("preview");
                case "KeyC":
                    return openTool("crop");
                case "KeyX":
                    return openTool("compare");
                case "KeyB":
                    return openTool("draw", "brush");
                case "KeyE":
                    return openTool("draw", "eraser");
                case "KeyL":
                    return openTool("draw", "line");
                case "KeyT":
                    // Otherwise the letter gets typed into the new text.
                    e.preventDefault();
                    return openTool("draw", "text");
                case "BracketLeft":
                    return resizeBrush(-1);
                case "BracketRight":
                    return resizeBrush(1);
                case "Escape":
                    return openTool("preview");
                case "Enter":
                    if (tool === "crop" && !(e.target instanceof HTMLButtonElement)) openTool("preview");
                    return;
                case "F2":
                    e.preventDefault();
                    uiStore.set({
                        renamingId: imageStore.get().activeId ?? entries[0].id,
                    });
                    return;
                case "Space":
                    peek(e);
            }
        };
        const stopPeeking = () => {
            if (uiStore.get().peeking) uiStore.set({ peeking: false });
        };
        const onKeyUp = (e: KeyboardEvent) => e.code === "Space" && stopPeeking();
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        window.addEventListener("blur", stopPeeking);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
            window.removeEventListener("blur", stopPeeking);
        };
    }, []);
}

export function ImageWorkspace() {
    const t = useText(imageMessages);
    const phase = useImageStore((state) => state.phase);
    const run = useImageStore((state) => state.run);
    const isEmpty = useImageStore((state) => state.entries.length === 0);
    const sheetOpen = useUi((state) => state.sheetOpen);
    const reviewing = useUi((state) => state.reviewing);
    /** On small screens cropping and drawing get the room of the tray. */
    const isFocused =
        useImageStore((state) => state.tool === "crop" || state.tool === "draw") &&
        phase === "edit";
    const { add, addSamples, pasteFromClipboard } = useAddFiles();
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const dragDepth = useRef(0);

    useEffect(() => loadSettings(), []);
    useShortcuts();

    const addRef = useRef(add);
    const shareLost = useRef(t.shareLost);
    useEffect(() => {
        addRef.current = add;
        shareLost.current = t.shareLost;
    }, [add, t]);

    // A link to one tool, such as #background.
    useEffect(() => {
        const readGoal = () => {
            const goal = location.hash.slice(1);
            if (isGoal(goal)) startGoal(goal);
        };
        readGoal();
        window.addEventListener("hashchange", readGoal);
        return () => window.removeEventListener("hashchange", readGoal);
    }, []);
    useEffect(() => {
        const { goal } = uiStore.get();
        if (!isEmpty && goal) startGoal(goal);
    }, [isEmpty]);

    // Photos sent here with "Share" on a phone.
    useEffect(() => {
        void takeSharedFiles().then((files) => {
            if (files.length > 0) void addRef.current(toIncoming(files));
        });
    }, []);

    useEffect(() => {
        const onPaste = (e: ClipboardEvent) => {
            if (isEditing(e.target)) return;
            const files = getTransferFiles(e.clipboardData);
            if (files.length === 0 || imageStore.get().phase === "processing") return;
            e.preventDefault();
            void addRef.current(toIncoming(files));
        };
        window.addEventListener("paste", onPaste);
        return () => window.removeEventListener("paste", onPaste);
    }, []);

    // Files opened from the system with the installed app.
    useEffect(() => {
        (window as LaunchWindow).launchQueue?.setConsumer(async ({ files, targetURL }) => {
            // An open window is only brought to the front, without the files.
            if (targetURL && new URL(targetURL).pathname === "/share") toast.info(shareLost.current);
            if (!files?.length) return;
            const opened = await Promise.all(files.map((handle) => handle.getFile()));
            void addRef.current(toIncoming(opened));
        });
    }, []);

    const process = async () => {
        uiStore.set({ sheetOpen: false, renamingId: null, reviewing: false });
        const outcome = await processBatch();
        if (outcome === "cancelled") toast.info(t.cancelled);
        if (outcome === "failed") toast.error(t.allFailed);
    };

    const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes("Files");
    const choose = () => inputRef.current?.click();

    return (
        <div
            className="relative flex h-full flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_23.25rem]"
            onDragEnter={(e) => {
                if (!hasFiles(e)) return;
                e.preventDefault();
                dragDepth.current++;
                setDragging(true);
            }}
            onDragOver={(e) => hasFiles(e) && e.preventDefault()}
            onDragLeave={(e) => {
                if (!hasFiles(e)) return;
                dragDepth.current = Math.max(0, dragDepth.current - 1);
                if (dragDepth.current === 0) setDragging(false);
            }}
            onDrop={(e) => {
                if (!hasFiles(e)) return;
                e.preventDefault();
                dragDepth.current = 0;
                setDragging(false);
                if (phase !== "processing") void readTransfer(e.dataTransfer).then(add);
            }}
        >
            <input
                ref={inputRef}
                type="file"
                multiple
                accept={ACCEPT}
                aria-label={t.chooseFiles}
                className="hidden"
                onChange={(e) => {
                    const files = toIncoming(e.target.files ?? []);
                    e.target.value = "";
                    if (files.length > 0) void add(files);
                }}
            />
            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                {isEmpty ? (
                    <EmptyState onChoose={choose} onPaste={pasteFromClipboard} onSample={(sample) => addSamples([sample])} dragging={dragging} />
                ) : phase === "results" && !reviewing ? (
                    <ResultsView />
                ) : (
                    <Stage />
                )}
                <div className={cn(isEmpty ? "hidden" : ((phase === "results" && !reviewing) || isFocused) && "hidden lg:block")}>
                    <FileTray onAdd={choose} />
                </div>
            </div>

            {/* Settings: a column on wide screens, a sheet on small ones */}
            <aside className="hidden min-h-0 flex-col border-l border-line bg-panel lg:flex">
                <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-3 pb-4 [scrollbar-width:thin]">
                    {phase === "processing" && run ? (
                        <ProcessingPanel run={run} />
                    ) : phase === "results" ? (
                        <ResultsPanel />
                    ) : (
                        <SettingsPanel />
                    )}
                </div>
                <SummaryBar onProcess={process} />
            </aside>
            {sheetOpen && phase === "edit" && !isFocused && (
                <div
                    className="absolute inset-0 z-20 animate-fade bg-black/55 lg:hidden"
                    onClick={() => uiStore.set({ sheetOpen: false })}
                />
            )}
            <div className="relative z-30 shrink-0 lg:hidden">
                {phase !== "results" && (
                    <div className="border-t border-line-2 bg-panel px-4 pt-2 pb-3">
                        {phase === "processing" && run ? (
                            <ProcessingPanel run={run} />
                        ) : isFocused ? (
                            <div className="max-h-[32dvh] overflow-y-auto pt-1">
                                <SettingsPanel view="focus" />
                            </div>
                        ) : (
                            <SettingsPanel view="peek" />
                        )}
                    </div>
                )}
                <div className="relative">
                    {sheetOpen && phase === "edit" && !isFocused && (
                        <div className="absolute inset-x-0 bottom-full max-h-[62dvh] animate-sheet overflow-y-auto border-t border-line-2 bg-panel px-4 pt-2 pb-3">
                            <SettingsPanel view="sheet" />
                        </div>
                    )}
                    <SummaryBar onProcess={process} mobile />
                </div>
            </div>

            {dragging && !isEmpty && (
                <div className="pointer-events-none absolute inset-3 z-40 flex animate-fade items-center justify-center border-2 border-dashed border-acc bg-bg/85">
                    <p className="text-xl font-semibold">{t.dropHere}</p>
                </div>
            )}
        </div>
    );
}
