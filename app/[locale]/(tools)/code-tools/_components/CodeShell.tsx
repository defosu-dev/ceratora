"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { loadCode } from "@/lib/code/store";
import { isToolId } from "@/lib/code/tools";
import { codeMessages } from "@/lib/i18n/code";
import { useSelectedLayoutSegment } from "next/navigation";
import {
    createContext,
    type DragEvent,
    type ReactNode,
    type RefObject,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";
import { ToolIndex } from "./ToolIndex";

interface InputHandler {
    onText: (text: string, fileName?: string) => void;
    onFile?: (file: File) => void;
}

const HandlerContext = createContext<RefObject<InputHandler | null> | null>(null);

/** Receives what is pasted outside a field or dropped on the page. */
export function useInputHandler(onText: InputHandler["onText"], onFile?: InputHandler["onFile"]) {
    const ref = useContext(HandlerContext);
    useEffect(() => {
        if (!ref) return;
        const handler = { onText, onFile };
        ref.current = handler;
        return () => {
            if (ref.current === handler) ref.current = null;
        };
    });
}

/** Gives a file to the open tool, as text when it only takes text. */
export async function readFile(file: File, { onText, onFile }: InputHandler) {
    if (onFile) onFile(file);
    else onText(await file.text(), file.name);
}

const isField = (target: EventTarget | null) =>
    target instanceof Element && target.closest("input, textarea, [contenteditable]") !== null;

export function CodeShell({ children }: { children: ReactNode }) {
    const t = useText(codeMessages);
    const segment = useSelectedLayoutSegment();
    const active = segment && isToolId(segment) ? segment : null;
    const handler = useRef<InputHandler | null>(null);
    const [dragging, setDragging] = useState(false);
    const depth = useRef(0);

    useEffect(loadCode, []);

    useEffect(() => {
        const onPaste = (e: ClipboardEvent) => {
            if (!handler.current || !e.clipboardData) return;
            const file = e.clipboardData.files[0];
            // A picture pasted into a text field still belongs to the tool.
            if (file && (handler.current.onFile || !isField(e.target))) {
                e.preventDefault();
                void readFile(file, handler.current);
                return;
            }
            if (isField(e.target)) return;
            const text = e.clipboardData.getData("text/plain");
            if (!text) return;
            e.preventDefault();
            handler.current.onText(text.replace(/\r\n?/g, "\n"));
        };
        window.addEventListener("paste", onPaste);
        return () => window.removeEventListener("paste", onPaste);
    }, []);

    const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes("Files");
    return (
        <HandlerContext value={handler}>
            <div
                className="relative h-full lg:grid lg:grid-cols-[13.25rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)]"
                onDragEnter={(e) => {
                    if (!hasFiles(e)) return;
                    e.preventDefault();
                    depth.current++;
                    setDragging(true);
                }}
                onDragOver={(e) => hasFiles(e) && e.preventDefault()}
                onDragLeave={(e) => {
                    if (!hasFiles(e)) return;
                    depth.current = Math.max(0, depth.current - 1);
                    if (depth.current === 0) setDragging(false);
                }}
                onDrop={(e) => {
                    if (!hasFiles(e)) return;
                    e.preventDefault();
                    depth.current = 0;
                    setDragging(false);
                    const file = e.dataTransfer.files[0];
                    if (file && handler.current) void readFile(file, handler.current);
                }}
            >
                <ToolIndex active={active} />
                <div key={segment} className="h-full min-h-0 min-w-0 animate-page">
                    {children}
                </div>
                {dragging && (
                    <div className="pointer-events-none absolute inset-3 z-40 flex animate-fade items-center justify-center border-2 border-dashed border-acc bg-bg/85">
                        <p className="text-xl font-semibold">{t.dropFile}</p>
                    </div>
                )}
            </div>
        </HandlerContext>
    );
}
