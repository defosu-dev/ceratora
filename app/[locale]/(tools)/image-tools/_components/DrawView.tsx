"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { imageMessages } from "@/lib/i18n/image";
import { addStroke, changeStrokes, type Entry, updateStroke } from "@/lib/image/store";
import { getInk, getTextSize, LINE_HEIGHT, PLATE, TEXT_FONTS, TEXT_SIZE } from "@/lib/image/text";
import type { PaintStroke } from "@/lib/image/types";
import { getAlt } from "@/lib/site";
import { cn } from "@/lib/utils";
import { type CSSProperties, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PaintLayer } from "./PaintLayer";
import { uiStore, useUi } from "./uiState";

type Point = [number, number];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const select = (textId: string | null) => uiStore.set({ textId });

/** A press that moves less than this, in px, is a click. */
const CLICK_SLOP = 4;

/** The image with its strokes and texts, ready for more of them. */
export function DrawView({ image, entry }: { image: ImageBitmap | OffscreenCanvas; entry: Entry }) {
    const { paintTool, paintColor, paintSize } = useUi((state) => state);
    /** A text being moved, resized or typed; it isn't saved yet. */
    const [draft, setDraft] = useState<PaintStroke | null>(null);
    const [typing, setTyping] = useState(false);
    const strokes = entry.edits.strokes.map((stroke) =>
        stroke.id === draft?.id ? { ...draft, hidden: typing } : stroke,
    );
    const shown = useStableStrokes(strokes);
    return (
        <>
            <PaintLayer
                image={image}
                alt={getAlt(entry.file.name)}
                strokes={shown}
                tool={paintTool}
                color={paintColor}
                size={paintSize}
                onStroke={addStroke}
            />
            {paintTool === "text" && (
                <TextLayer
                    image={image}
                    strokes={strokes}
                    draft={draft}
                    setDraft={setDraft}
                    typing={typing}
                    setTyping={setTyping}
                />
            )}
        </>
    );
}

/** The same array while its strokes stay the same, so they aren't redrawn. */
function useStableStrokes(strokes: PaintStroke[]) {
    const [stable, setStable] = useState(strokes);
    const key = JSON.stringify(strokes.map(({ id, tool, ...rest }) => (tool === "text" ? { id, ...rest } : [id, rest.hidden])));
    const [lastKey, setLastKey] = useState(key);
    if (key === lastKey) return stable;
    setLastKey(key);
    setStable(strokes);
    return strokes;
}

interface TextLayerProps {
    image: { width: number; height: number };
    strokes: PaintStroke[];
    draft: PaintStroke | null;
    setDraft: (stroke: PaintStroke | null) => void;
    typing: boolean;
    setTyping: (typing: boolean) => void;
}

function TextLayer({ image, strokes, draft, setDraft, typing, setTyping }: TextLayerProps) {
    const t = useText(imageMessages);
    const { textId, textSize, textStyle, paintColor } = useUi((state) => state);
    const layerRef = useRef<HTMLDivElement>(null);
    const press = useRef<{ stroke: PaintStroke; start: Point; x: number; y: number; moved: boolean; wasSelected: boolean; resize: boolean } | null>(null);

    const texts = strokes.filter((stroke) => stroke.tool === "text" && !(stroke.hidden && stroke.id !== draft?.id));
    const selected = texts.find((stroke) => stroke.id === textId) ?? null;
    const edited = typing ? draft : null;

    const toImage = (e: PointerEvent): Point => {
        const rect = layerRef.current!.getBoundingClientRect();
        return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
    };

    /** The middle of the text stays on the image. */
    const keepInside = (stroke: PaintStroke): PaintStroke => {
        const size = getTextSize(stroke, image.width, image.height);
        const [x, y] = stroke.points[0];
        return {
            ...stroke,
            points: [[clamp(x, -size.width / 2, 1 - size.width / 2), clamp(y, -size.height / 2, 1 - size.height / 2)]],
        };
    };

    const startTyping = (stroke: PaintStroke) => {
        setDraft(stroke);
        setTyping(true);
        select(stroke.id);
    };

    const finishTyping = () => {
        if (!edited?.text) return;
        const isSaved = strokes.some((stroke) => stroke.id === edited.id);
        if (!edited.text.value.trim()) {
            if (isSaved) changeStrokes((all) => all.filter((stroke) => stroke.id !== edited.id));
            select(null);
        } else if (isSaved) {
            updateStroke(edited.id, () => edited);
        } else {
            addStroke(keepInside(edited));
        }
        setTyping(false);
        setDraft(null);
    };

    // Keys for the selected text come before those of the workspace.
    useEffect(() => {
        if (!selected || typing) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.target instanceof Element && e.target.closest("input, textarea, [role=slider], [role=menu]")) return;
            const step = e.shiftKey ? 0.02 : 0.002;
            const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
            if (move) {
                updateStroke(
                    selected.id,
                    (stroke) => keepInside({ ...stroke, points: [[stroke.points[0][0] + move[0], stroke.points[0][1] + move[1]]] }),
                    "move",
                );
            } else if (e.key === "Delete" || e.key === "Backspace") {
                changeStrokes((all) => all.filter((stroke) => stroke.id !== selected.id));
            } else if (e.key === "Escape") {
                select(null);
            } else if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
                startTyping(selected);
            } else {
                return;
            }
            e.preventDefault();
            e.stopPropagation();
        };
        window.addEventListener("keydown", onKey, true);
        return () => window.removeEventListener("keydown", onKey, true);
    });

    const onTextDown = (e: PointerEvent<HTMLElement>, stroke: PaintStroke, resize = false) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        if (typing) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        press.current = { stroke, start: toImage(e), x: e.clientX, y: e.clientY, moved: false, wasSelected: stroke.id === textId, resize };
        select(stroke.id);
    };

    const onTextMove = (e: PointerEvent<HTMLElement>) => {
        const current = press.current;
        if (!current) return;
        e.stopPropagation();
        if (!current.moved && Math.hypot(e.clientX - current.x, e.clientY - current.y) < CLICK_SLOP) return;
        current.moved = true;
        const [x, y] = toImage(e);
        const { stroke, start } = current;
        const [left, top] = stroke.points[0];
        if (current.resize) {
            const ratio = Math.max((x - left) / (start[0] - left), (y - top) / (start[1] - top));
            setDraft({ ...stroke, size: clamp(stroke.size * ratio, TEXT_SIZE.min, TEXT_SIZE.max) });
        } else {
            setDraft(keepInside({ ...stroke, points: [[left + x - start[0], top + y - start[1]]] }));
        }
    };

    const onTextUp = (e: PointerEvent<HTMLElement>) => {
        const current = press.current;
        if (!current) return;
        e.stopPropagation();
        press.current = null;
        if (!current.moved) {
            if (current.wasSelected && !current.resize) startTyping(current.stroke);
            return;
        }
        if (draft) {
            updateStroke(draft.id, () => draft);
            if (current.resize) uiStore.set({ textSize: draft.size });
        }
        setDraft(null);
    };

    const getBox = (stroke: PaintStroke): CSSProperties => {
        const size = getTextSize(stroke, image.width, image.height);
        return {
            left: `${stroke.points[0][0] * 100}%`,
            top: `${stroke.points[0][1] * 100}%`,
            width: `${size.width * 100}%`,
            height: `${size.height * 100}%`,
            fontSize: `${stroke.size * 100}cqw`,
        };
    };

    return (
        <div
            ref={layerRef}
            className="absolute inset-0 cursor-text touch-none [container-type:size]"
            onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                // Keeps the focus where it is until the press ends.
                e.preventDefault();
            }}
            onPointerUp={(e) => {
                if (e.button !== 0) return;
                // Leaving the field saves the text.
                if (typing) return (document.activeElement as HTMLElement).blur();
                if (selected) return select(null);
                const [x, y] = toImage(e);
                startTyping({
                    id: crypto.randomUUID(),
                    tool: "text",
                    color: paintColor,
                    size: textSize,
                    // The first line is where the click was.
                    points: [[x, y - (textSize * LINE_HEIGHT * image.width) / image.height / 2]],
                    text: { ...textStyle, value: "" },
                });
            }}
        >
            {texts.map((stroke) => {
                if (stroke.id === edited?.id) return null;
                const isSelected = stroke.id === textId;
                return (
                    <div
                        key={stroke.id}
                        role="button"
                        tabIndex={0}
                        aria-label={stroke.text!.value}
                        aria-pressed={isSelected}
                        onFocus={() => !press.current && select(stroke.id)}
                        onPointerDown={(e) => onTextDown(e, stroke)}
                        onPointerMove={onTextMove}
                        onPointerUp={onTextUp}
                        onPointerCancel={onTextUp}
                        className="group absolute cursor-move touch-none outline-none"
                        style={getBox(stroke)}
                    >
                        <i
                            className={cn(
                                "absolute -inset-x-[0.35em] -inset-y-[0.15em] border",
                                isSelected ? "border-acc" : "border-transparent group-hover:border-dashed group-hover:border-acc",
                            )}
                        />
                        {isSelected && (
                            <span
                                role="presentation"
                                onPointerDown={(e) => onTextDown(e, stroke, true)}
                                onPointerMove={onTextMove}
                                onPointerUp={onTextUp}
                                onPointerCancel={onTextUp}
                                // The square is small, the area around it is easy to hit.
                                className="absolute -right-[0.35em] -bottom-[0.15em] flex size-7 translate-1/2 cursor-nwse-resize touch-none items-center justify-center"
                            >
                                <i className="size-3 border-2 border-acc bg-white" />
                            </span>
                        )}
                    </div>
                );
            })}
            {edited?.text && (
                <Typing
                    stroke={edited}
                    label={t.textLabel}
                    style={getBox(edited)}
                    onChange={(value) => setDraft({ ...edited, text: { ...edited.text!, value } })}
                    onDone={finishTyping}
                />
            )}
        </div>
    );
}

function Typing({
    stroke,
    label,
    style,
    onChange,
    onDone,
}: {
    stroke: PaintStroke;
    label: string;
    style: CSSProperties;
    onChange: (value: string) => void;
    onDone: () => void;
}) {
    const ref = useRef<HTMLTextAreaElement>(null);
    /** Removing the field can take its focus away, which would end it twice. */
    const isDone = useRef(false);
    const finish = () => {
        if (isDone.current) return;
        isDone.current = true;
        onDone();
    };
    const text = stroke.text!;
    const isPlate = text.look === "plate";
    const ink = isPlate ? getInk(stroke.color) : stroke.color;
    // In the same turn as the click: otherwise phones don't open the keyboard.
    useLayoutEffect(() => {
        ref.current?.focus({ preventScroll: true });
        ref.current?.select();
    }, []);
    return (
        <div className="absolute" style={style}>
            <i
                className="absolute border border-dashed border-acc"
                style={{
                    inset: `-${PLATE.y}em -${PLATE.x}em`,
                    // Room for the cursor in an empty text.
                    minWidth: `${PLATE.x * 2 + 0.3}em`,
                    borderRadius: isPlate ? `${PLATE.radius}em` : undefined,
                    backgroundColor: isPlate ? stroke.color : undefined,
                }}
            />
            <textarea
                ref={ref}
                aria-label={label}
                value={text.value}
                wrap="off"
                spellCheck={false}
                onChange={(e) => onChange(e.target.value)}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onBlur={finish}
                onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) {
                        e.preventDefault();
                        finish();
                    }
                }}
                className="absolute top-0 left-0 block h-full w-full resize-none overflow-hidden border-0 bg-transparent p-0 whitespace-pre outline-none"
                style={{
                    // A little wider, or the browser scrolls to show the cursor.
                    width: "calc(100% + 0.3em)",
                    marginLeft: { left: 0, center: "-0.15em", right: "-0.3em" }[text.align],
                    fontFamily: TEXT_FONTS[text.font],
                    fontSize: "inherit",
                    fontWeight: text.bold ? 700 : 400,
                    lineHeight: LINE_HEIGHT,
                    letterSpacing: 0,
                    textAlign: text.align,
                    color: ink,
                    caretColor: ink,
                    ...(text.look === "outline" && {
                        WebkitTextStroke: `0.16em ${getInk(stroke.color)}`,
                        paintOrder: "stroke fill",
                    }),
                }}
            />
        </div>
    );
}
