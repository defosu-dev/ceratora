"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { ColorPicker } from "@/app/[locale]/_components/ColorPicker";
import { useText } from "@/app/[locale]/_components/useText";
import {
    BlockSlider,
    Choice,
    Field,
    HudButton,
    IconButton,
    Label,
    Note,
    Section,
    Segmented,
    Toggle,
} from "@/components/hud";
import { BackgroundRemover } from "@/lib/backgroundRemover";
import { getKilobytes } from "@/lib/files";
import { format } from "@/lib/i18n";
import { imageMessages } from "@/lib/i18n/image";
import { shellMessages } from "@/lib/i18n/shell";
import { CropUtils, getFittingSide } from "@/lib/image/geometry";
import { getUniqueName } from "@/lib/image/names";
import { FORMAT_LABELS, RECIPES, type RecipeId } from "@/lib/image/settings";
import {
    type CropAspect,
    changeStrokes,
    deleteRecipe,
    editImages,
    isIncluded,
    NEW_EDITS,
    pickRecipe,
    redoStroke,
    renameEntry,
    resetAll,
    saveRecipe,
    type Scope,
    selectAll,
    setOutput,
    setSettings,
    undoStroke,
    updateStroke,
    useActiveEntry,
    useImageStore,
    useOutputNames,
} from "@/lib/image/store";
import { isSvg } from "@/lib/image/decode";
import type { BackgroundEdit, BackgroundFill, EncodedImage, PaintTool, TextStyle } from "@/lib/image/types";
import { stripExtension } from "@/lib/image/names";
import { TEXT_FONTS, TEXT_SIZE } from "@/lib/image/text";
import { cn } from "@/lib/utils";
import * as SliderPrimitive from "@radix-ui/react-slider";
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    Bold,
    Bookmark,
    Brush,
    Camera,
    CaseLower,
    CaseSensitive,
    ChevronDown,
    CircleCheck,
    Crop,
    Download,
    Droplets,
    Eraser,
    Eye,
    EyeOff,
    FileImage,
    FilePen,
    Gem,
    Globe,
    Grid2x2,
    ImageIcon,
    ImageOff,
    Images,
    type LucideIcon,
    Palette,
    RectangleEllipsis,
    Redo2,
    RotateCcw,
    Scaling,
    Save,
    Share2,
    Shrink,
    Slash,
    SlidersHorizontal,
    SquareDashed,
    SquareRoundCorner,
    Target,
    Trash2,
    Type,
    Undo2,
} from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { applyCrop, ASPECTS, getAspectRatio } from "./Stage";
import { cornerIcon, ratioIcon } from "./shapeIcons";
import { getTotals } from "./totals";
import {
    openTool,
    PAINT_SIZE,
    selectText,
    setText,
    type SectionId,
    toggleSection,
    uiStore,
    useUi,
} from "./uiState";

/** A number field that only reports values in range. Empty means null, and up and down change it by 1 or 10. */
function NumberField({
    value,
    onChange,
    min = 1,
    max = 20000,
    ...props
}: {
    value: number | null;
    onChange: (value: number | null) => void;
    min?: number;
    max?: number;
    label: string;
    suffix?: string;
    placeholder?: string;
    className?: string;
    inputClassName?: string;
}) {
    const [draft, setDraft] = useState<string | null>(null);
    const clamp = (next: number) => Math.min(max, Math.max(min, next));
    return (
        <Field
            {...props}
            inputMode="numeric"
            value={draft ?? (value === null ? "" : String(value))}
            onChange={(e) => {
                const text = e.target.value.replace(/\D/g, "");
                setDraft(text);
                if (text === "") return onChange(null);
                const next = Number(text);
                if (next >= min && next <= max) onChange(next);
            }}
            onKeyDown={(e) => {
                if (e.key === "Enter") return e.currentTarget.blur();
                const direction = { ArrowUp: 1, ArrowDown: -1 }[e.key];
                if (!direction || value === null) return;
                e.preventDefault();
                setDraft(null);
                onChange(clamp(value + direction * (e.shiftKey ? 10 : 1)));
            }}
            onBlur={() => {
                // Too small or too large a number becomes the closest one.
                if (draft && clamp(Number(draft)) !== Number(draft)) onChange(clamp(Number(draft)));
                setDraft(null);
            }}
        />
    );
}

const NAME_LENGTH = 30;

/** Saves the current values as a recipe, or deletes the saved one in use. */
function RecipeActions() {
    const t = useText(imageMessages);
    const id = useImageStore((state) => state.settings.recipe);
    const recipes = useImageStore((state) => state.recipes);
    const [name, setName] = useState<string | null>(null);
    const own = recipes.find((recipe) => recipe.id === id);
    if (own) {
        return (
            <HudButton size="sm" kind="quiet" icon={Trash2} className="mt-1.5 w-full min-w-0" onClick={() => deleteRecipe(own.id)}>
                <span className="truncate">{format(t.deleteRecipe, { name: own.name })}</span>
            </HudButton>
        );
    }
    if (id !== "custom") return null;
    if (name === null) {
        return (
            <HudButton size="sm" kind="dashed" icon={Save} className="mt-2 w-full" onClick={() => setName("")}>
                {t.saveRecipe}
            </HudButton>
        );
    }
    const clean = name.trim();
    const isTaken = recipes.some((recipe) => recipe.name.toLowerCase() === clean.toLowerCase());
    return (
        <form
            className="mt-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (!clean) return;
                saveRecipe(clean);
                setName(null);
            }}
            onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                e.stopPropagation();
                setName(null);
            }}
        >
            <div className="flex gap-2">
                <Field
                    autoFocus
                    label={t.recipeName}
                    placeholder={t.recipeNameExample}
                    maxLength={NAME_LENGTH}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="min-w-0 flex-1"
                />
                <HudButton type="submit" size="sm" disabled={!clean} icon={isTaken ? RotateCcw : Save}>
                    {isTaken ? t.replace : t.save}
                </HudButton>
            </div>
            <p className="mt-1.5 text-xs text-tx-3">{isTaken ? t.recipeTaken : t.recipeNote}</p>
        </form>
    );
}

function RecipeTiles({ disabled, compact }: { disabled?: boolean; compact?: boolean }) {
    const KB = getKilobytes(useAppProvider().locale);
    const t = useText(imageMessages);
    const recipe = useImageStore((state) => state.settings.recipe);
    const saved = useImageStore((state) => state.recipes);
    const tiles: { id: RecipeId; icon: LucideIcon; name: string; hint: string }[] = [
        { id: "web", icon: Globe, name: t.recipeWeb, hint: `WebP ≤${RECIPES.web.maxKB} ${KB}` },
        { id: "lossless", icon: Gem, name: t.recipeLossless, hint: "PNG · 100%" },
        { id: "social", icon: Share2, name: t.recipeSocial, hint: "JPEG · 1080" },
        { id: "custom", icon: SlidersHorizontal, name: t.recipeCustom, hint: t.recipeCustomHint },
        ...saved.map(({ id, name, format, mode, quality, maxKB }) => ({
            id,
            icon: Bookmark,
            name,
            hint: `${FORMAT_LABELS[format]} ${mode === "manual" ? `${quality}%` : maxKB === null ? "" : `≤${maxKB} ${KB}`}`,
        })),
    ];
    return (
        <div
            role="radiogroup"
            aria-label={t.recipe}
            className={cn("grid gap-2", compact ? "grid-flow-col overflow-x-auto [scrollbar-width:none]" : "grid-cols-2",
                // A cut-off tile shows that there are more.
                compact && (saved.length > 0 ? "auto-cols-[calc(25%-1rem)]" : "auto-cols-[calc(25%-6px)]"))}
        >
            {tiles.map(({ id, icon: Icon, name, hint }) => {
                const active = id === recipe && !disabled;
                return (
                    <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        disabled={disabled}
                        onClick={() => pickRecipe(id)}
                        className={cn(
                            "relative flex flex-col rounded-md border text-left transition-[background-color,border-color,transform] duration-160 ease-out active:scale-98 disabled:opacity-50",
                            compact ? "gap-2.5 p-2" : "h-19.5 justify-between p-3",
                            active
                                ? "border-act bg-act text-on-act"
                                : "border-line-2 bg-card hover:border-line-3",
                        )}
                    >
                        <Icon className={cn("size-4.5", active ? "text-act-ic" : "text-tx-2")} />
                        <span className="min-w-0 max-w-full">
                            <span className={cn("block truncate font-medium", compact ? "text-xs" : "text-sm")}>{name}</span>
                            {!compact && (
                                <span className={cn("label block truncate text-[0.5625rem]", active ? "opacity-80" : "text-tx-3")}>
                                    {hint}
                                </span>
                            )}
                        </span>
                        {active && !compact && (
                            <CircleCheck className="absolute top-3 right-3 size-4.5" />
                        )}
                    </button>
                );
            })}
        </div>
    );
}

/** Says what was done so that files don't get heavier, or why they did. */
function WeightNotes() {
    const t = useText(imageMessages);
    const settings = useImageStore((state) => state.settings);
    const entries = useImageStore((state) => state.entries);
    const estimates = useImageStore((state) => state.estimates);
    const { files, images } = getTotals(entries.filter(isIncluded), settings, estimates);
    const count = (test: (image: EncodedImage, file: File) => boolean) =>
        images.filter((image, i) => image && test(image, files[i].file)).length;
    const kept = count((image) => image.adjusted === "kept");
    const lowered = count((image) => image.adjusted === "lowered");
    const heavier = count((image, file) => image.blob.size > file.size && !isSvg(file));
    return (
        <>
            {kept > 0 && <Note tone="ok">{format(t.keptNote, { n: kept })}</Note>}
            {lowered > 0 && <Note tone="ok">{format(t.loweredNote, { n: lowered })}</Note>}
            {heavier > 0 && <Note tone="acc">{format(settings.format === "png" ? t.heavierPng : t.heavierNote, { n: heavier })}</Note>}
        </>
    );
}

const TARGET_MAX = 250;

function OutputSection() {
    const KB = getKilobytes(useAppProvider().locale);
    const t = useText(imageMessages);
    const shell = useText(shellMessages);
    const settings = useImageStore((state) => state.settings);
    const entries = useImageStore((state) => state.entries);
    const estimates = useImageStore((state) => state.estimates);
    const { images } = getTotals(entries.filter(isIncluded), settings, estimates);
    const tooBig = images.filter((image) => image?.missedTarget).map((image) => image!);
    const missed = tooBig.length;
    const { maxKB } = settings;
    const limits = [35, 100, 200];
    return (
        <>
            <div>
                <Label>{t.format}</Label>
                <Choice
                    label={t.format}
                    columns={4}
                    value={settings.format}
                    onChange={(value) => setOutput({ format: value })}
                    options={[
                        { value: "webp", label: "WebP", icon: Globe, hint: t.webpHint },
                        { value: "avif", label: "AVIF", icon: Shrink, hint: t.avifHint },
                        { value: "jpeg", label: "JPEG", icon: Camera, hint: t.jpegHint },
                        { value: "png", label: "PNG", icon: Grid2x2, hint: t.pngHint },
                    ]}
                />
            </div>
            <Segmented
                label={t.qualityMode}
                value={settings.mode}
                onChange={(mode) => setOutput({ mode, ...(mode === "fit" && maxKB === null && { maxKB: RECIPES.web.maxKB }) })}
                options={[
                    { value: "fit", label: t.modeFit, icon: Target },
                    { value: "manual", label: t.modeManual, icon: SlidersHorizontal },
                ]}
            />
            {settings.mode === "fit" ? (
                <div>
                    <Label
                        className="mb-1"
                        right={
                            <span className="flex items-center gap-1.5 font-mono text-[0.8125rem]">
                                ≤
                                <NumberField
                                    label={`${t.targetSize}, ${KB}`}
                                    value={maxKB}
                                    onChange={(value) => setOutput({ maxKB: value })}
                                    max={100000}
                                    suffix={KB}
                                    placeholder="∞"
                                    className="h-7 w-22"
                                    inputClassName="text-right"
                                />
                            </span>
                        }
                    >
                        {t.targetSize}
                    </Label>
                    <SliderPrimitive.Root
                        value={[Math.min(TARGET_MAX, maxKB ?? TARGET_MAX)]}
                        min={5}
                        max={TARGET_MAX}
                        step={5}
                        onValueChange={([value]) => setOutput({ maxKB: value })}
                        className="relative flex h-6 touch-none items-center"
                    >
                        <SliderPrimitive.Track className="relative h-1.5 w-full rounded-full bg-line-2">
                            <SliderPrimitive.Range className="absolute h-full rounded-full bg-acc" />
                        </SliderPrimitive.Track>
                        <SliderPrimitive.Thumb aria-label={t.targetSize} className="block h-5.5 w-1 rounded-full bg-acc" />
                    </SliderPrimitive.Root>
                    <div className="relative h-2" aria-hidden>
                        {images.map((image, i) =>
                            image ? (
                                <i
                                    key={i}
                                    className={cn(
                                        "absolute top-0 size-2 -translate-x-1/2 rounded-full transition-[left] duration-240 ease-out",
                                        image.missedTarget ? "bg-err" : "bg-ok",
                                    )}
                                    style={{
                                        left: `${Math.min(1, Math.max(0, (image.blob.size / 1024 - 5) / (TARGET_MAX - 5))) * 100}%`,
                                    }}
                                />
                            ) : null,
                        )}
                    </div>
                    {missed > 0 ? (
                        <Note tone="acc" className="mt-2">
                            {format(t.missed, { n: missed })}
                            <HudButton
                                size="sm"
                                icon={Scaling}
                                className="mt-2 w-full"
                                onClick={() => {
                                    const side = Math.min(...tooBig.map((image) => getFittingSide(image, settings.maxKB! * 1024)));
                                    setOutput({ maxWidth: side, maxHeight: side });
                                }}
                            >
                                {t.reduceToFit}
                            </HudButton>
                        </Note>
                    ) : (
                        <p className="mt-2 text-xs text-tx-3">{t.dots}</p>
                    )}
                    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                        {[...limits, null].map((limit) => (
                            <button
                                key={limit ?? "none"}
                                type="button"
                                aria-pressed={maxKB === limit}
                                onClick={() => setOutput({ maxKB: limit })}
                                className={cn(
                                    "h-7 truncate rounded-sm border px-1 font-mono text-[0.6875rem] transition-colors",
                                    maxKB === limit
                                        ? "border-acc bg-acc/10 text-acc-tx"
                                        : "border-line-2 text-tx-2 hover:border-line-3 hover:text-tx",
                                )}
                            >
                                {limit === null ? t.noLimit : `${limit} ${KB}`}
                            </button>
                        ))}
                    </div>
                </div>
            ) : (
                <div>
                    <Label
                        className="mb-1"
                        right={<span className="font-mono text-[0.8125rem]">{settings.quality}%</span>}
                    >
                        {t.quality}
                    </Label>
                    <BlockSlider
                        label={t.quality}
                        min={10}
                        value={settings.quality}
                        onChange={(quality) => setOutput({ quality })}
                    />
                    <div className="label mt-1 flex justify-between text-[0.625rem] text-tx-3">
                        <span>{t.smaller}</span>
                        <span>{t.sharper}</span>
                    </div>
                    {settings.format === "png" && (
                        <p className="mt-2 text-xs text-tx-3">{t.losslessNote}</p>
                    )}
                </div>
            )}
            {settings.format === "png" && (
                <Toggle
                    icon={Shrink}
                    label={t.squeeze}
                    hint={t.squeezeHint}
                    checked={settings.squeeze}
                    onChange={(squeeze) => setOutput({ squeeze })}
                    onLabel={shell.on}
                    offLabel={shell.off}
                />
            )}
            {settings.format === "avif" && <p className="text-xs text-tx-3">{t.avifNote}</p>}
            <WeightNotes />
            {settings.format === "jpeg" && (
                <div>
                    <Label>{t.matte}</Label>
                    <ColorPicker
                        label={t.matte}
                        value={settings.matte}
                        onChange={(matte) => setOutput({ matte })}
                    />
                    <p className="mt-2 text-xs text-tx-3">{t.matteNote}</p>
                </div>
            )}
        </>
    );
}

function ScopePicker({
    value,
    onChange,
}: {
    value: Scope;
    onChange: (scope: Scope) => void;
}) {
    const t = useText(imageMessages);
    const count = useImageStore((state) => state.entries).filter(isIncluded).length;
    return (
        <div>
            <Label>{t.applyTo}</Label>
            <Segmented
                label={t.applyTo}
                value={value}
                onChange={onChange}
                options={[
                    { value: "one", label: t.thisImage, icon: ImageIcon },
                    { value: "selected", label: format(t.allSelected, { n: count }), icon: Images },
                ]}
            />
        </div>
    );
}

const ASPECT_ICONS = {
    free: SquareDashed,
    original: ImageIcon,
    ...(Object.fromEntries(
        ASPECTS.flatMap(({ id, ratio }) => (ratio ? [[id, ratioIcon(ratio)]] : [])),
    ) as Record<Exclude<CropAspect, "free" | "original">, ReturnType<typeof ratioIcon>>),
};

function SizeSection() {
    const t = useText(imageMessages);
    const settings = useImageStore((state) => state.settings);
    const entry = useActiveEntry();
    const scope = useUi((state) => state.cropScope);
    if (!entry) return null;
    const { crop, cropAspect } = entry.edits;
    const area = CropUtils.getArea(entry.width, entry.height, crop);
    const ratio = getAspectRatio(entry);

    const pickAspect = (aspect: CropAspect) => {
        openTool("crop");
        editImages(scope, (item) => {
            const next =
                aspect === "original"
                    ? item.width / item.height
                    : ASPECTS.find(({ id }) => id === aspect)?.ratio;
            return {
                cropAspect: aspect,
                ...(next &&
                    item.width > 0 && {
                        crop: CropUtils.fitAspect(next, item.width, item.height),
                    }),
            };
        });
    };

    const setArea = (change: Partial<typeof area>) => {
        const next = { ...area, ...change };
        if (ratio && change.width) next.height = Math.round(next.width / ratio);
        if (ratio && change.height) next.width = Math.round(next.height * ratio);
        const width = Math.min(next.width, entry.width);
        const height = Math.min(next.height, entry.height);
        applyCrop(
            entry,
            {
                x: Math.min(next.x, entry.width - width) / entry.width,
                y: Math.min(next.y, entry.height - height) / entry.height,
                width: width / entry.width,
                height: height / entry.height,
            },
            scope,
        );
    };

    return (
        <>
            <div>
                <Label>{t.maxSize}</Label>
                <div className="grid grid-cols-2 gap-2">
                    <NumberField
                        label={t.width}
                        suffix={t.width}
                        placeholder={t.auto}
                        value={settings.maxWidth}
                        onChange={(maxWidth) => setOutput({ maxWidth })}
                    />
                    <NumberField
                        label={t.height}
                        suffix={t.height}
                        placeholder={t.auto}
                        value={settings.maxHeight}
                        onChange={(maxHeight) => setOutput({ maxHeight })}
                    />
                </div>
                <p className="mt-2 text-xs text-tx-3">{t.sizeNote}</p>
            </div>
            <div>
                <Label
                    right={
                        crop && (
                            <button
                                type="button"
                                className="label text-[0.625rem] text-acc-tx hover:underline"
                                onClick={() => editImages(scope, () => ({ crop: null, cropAspect: "free" }))}
                            >
                                {t.resetCrop}
                            </button>
                        )
                    }
                >
                    {t.aspect}
                </Label>
                <Choice
                    label={t.aspect}
                    columns={4}
                    value={crop || cropAspect !== "free" ? cropAspect : null}
                    onChange={pickAspect}
                    options={ASPECTS.map(({ id }) => ({
                        value: id,
                        label: id === "free" ? t.free : id === "original" ? t.asOriginal : id,
                        icon: ASPECT_ICONS[id],
                    }))}
                    className="[&_button]:text-xs"
                />
            </div>
            <div>
                <Label>{t.cropArea}</Label>
                <div className="grid grid-cols-2 gap-2">
                    {(["width", "height", "x", "y"] as const).map((key) => (
                        <NumberField
                            key={key}
                            label={`${t.cropArea} ${key[0].toUpperCase()}`}
                            suffix={key[0].toUpperCase()}
                            min={key === "x" || key === "y" ? 0 : 1}
                            value={area[key]}
                            onChange={(value) => {
                                if (value === null) return;
                                openTool("crop");
                                setArea({ [key]: value });
                            }}
                        />
                    ))}
                </div>
            </div>
            <ScopePicker value={scope} onChange={(cropScope) => {
                uiStore.set({ cropScope });
                if (cropScope === "selected" && crop) applyCrop(entry, crop, "selected");
            }} />
        </>
    );
}

const NAMES_SHOWN = 5;

function NamesSection() {
    const t = useText(imageMessages);
    const shell = useText(shellMessages);
    const settings = useImageStore((state) => state.settings);
    const entries = useImageStore((state) => state.entries).filter(isIncluded);
    const names = useOutputNames();
    const all = entries.map((entry) => ({ id: entry.id, ...names.get(entry.id)! }));
    const clash = all.find((name) => name.duplicate);
    const taken = new Set(all.map((name) => `${name.folder}/${name.full}`.toLowerCase()));
    const next = clash && getUniqueName(clash.full, (name) => taken.has(`${clash.folder}/${name}`.toLowerCase()));

    const useNext = () => {
        if (!clash || !next) return;
        const end = clash.suffix.length;
        const whole = stripExtension(next).slice(clash.prefix.length);
        // The number goes before the suffix, so it stays part of the name.
        const counter = /-\d+$/.exec(whole)![0];
        renameEntry(clash.id, whole.slice(0, whole.length - counter.length - end) + counter);
    };
    return (
        <>
            <div>
                <Label>{t.newName}</Label>
                <Field
                    label={t.newName}
                    placeholder={all.length === 1 ? stripExtension(entries[0].file.name) : t.newNamePlaceholder}
                    value={settings.name}
                    onChange={(e) => setSettings({ name: e.target.value })}
                />
                <p className="mt-2 text-xs text-tx-3">{all.length > 1 ? t.newNameMany : t.newNameOne}</p>
            </div>
            <div>
                <Label>{t.addToName}</Label>
                <div className="grid grid-cols-2 gap-2">
                    <Field
                        label={t.prefix}
                        suffix={t.prefix}
                        value={settings.prefix}
                        onChange={(e) => setSettings({ prefix: e.target.value })}
                    />
                    <Field
                        label={t.suffix}
                        suffix={t.suffix}
                        value={settings.suffix}
                        onChange={(e) => setSettings({ suffix: e.target.value })}
                    />
                </div>
            </div>
            {all.length > 0 && (
                <div>
                    <Label>{t.namePreview}</Label>
                    <ul className="space-y-1.5 border border-line-2 bg-card px-2.5 py-2 font-mono text-[0.6875rem]">
                        {all.slice(0, NAMES_SHOWN).map((name) => (
                            <li key={name.id} className="truncate" title={name.full}>
                                {name.folder && <span className="text-tx-3">{name.folder}/</span>}
                                <b className="font-semibold text-acc-tx">{name.prefix}</b>
                                {name.base}
                                <b className="font-semibold text-acc-tx">{name.suffix}</b>
                                <span className="text-tx-3">.{name.extension}</span>
                            </li>
                        ))}
                        {all.length > NAMES_SHOWN && (
                            <li className="text-tx-3">{format(t.more, { n: all.length - NAMES_SHOWN })}</li>
                        )}
                    </ul>
                </div>
            )}
            <Toggle
                icon={CaseLower}
                label={t.tidy}
                hint={t.tidyHint}
                checked={settings.tidy}
                onChange={(tidy) => setSettings({ tidy })}
                onLabel={shell.on}
                offLabel={shell.off}
            />
            {clash && next && (
                <Note tone="acc">
                    {format(t.duplicate, { name: clash.full, next })}
                    <button type="button" onClick={useNext} className="mt-1 block font-medium text-acc-tx underline underline-offset-2">
                        {format(t.useName, { next })}
                    </button>
                </Note>
            )}
        </>
    );
}

/** Larger than any image, so the corners always form a circle or a pill. */
export const FULL_RADIUS = 9999;
const RADII = [0, 8, 12, 16, 24, 32, 48, FULL_RADIUS];
const CORNER_ICONS = Object.fromEntries(RADII.map((radius, i) => [radius, cornerIcon(i / (RADII.length - 1))]));

function CornersSection() {
    const t = useText(imageMessages);
    const entry = useActiveEntry();
    const scope = useUi((state) => state.radiusScope);
    if (!entry) return null;
    const radius = entry.edits.cornerRadius;
    const setRadius = (cornerRadius: number, to = scope) =>
        editImages(to, () => ({ cornerRadius }));
    return (
        <>
            <Choice
                label={t.radius}
                columns={4}
                value={String(radius)}
                onChange={(value) => setRadius(Number(value))}
                options={RADII.map((value) => ({
                    value: String(value),
                    label: value === FULL_RADIUS ? t.full : String(value),
                    icon: CORNER_ICONS[value],
                }))}
            />
            <div>
                <Label
                    className="mb-1"
                    right={
                        <NumberField
                            label={`${t.radius}, px`}
                            suffix="px"
                            min={0}
                            value={radius === FULL_RADIUS ? null : radius}
                            placeholder={t.full}
                            onChange={(value) => setRadius(value ?? 0)}
                            className="h-7 w-22"
                            inputClassName="text-right"
                        />
                    }
                >
                    {t.radius}
                </Label>
                <BlockSlider curved label={t.radius} max={500} value={Math.min(500, radius)} onChange={setRadius} />
            </div>
            <ScopePicker
                value={scope}
                onChange={(radiusScope) => {
                    uiStore.set({ radiusScope });
                    if (radiusScope === "selected") setRadius(radius, "selected");
                }}
            />
        </>
    );
}

function BackgroundSection() {
    const t = useText(imageMessages);
    const shell = useText(shellMessages);
    const entry = useActiveEntry();
    const jpeg = useImageStore((state) => state.settings.format === "jpeg");
    const status = useSyncExternalStore(
        BackgroundRemover.subscribe,
        BackgroundRemover.getStatus,
        BackgroundRemover.getStatus,
    );
    const [hasModel, setHasModel] = useState<boolean | null>(null);
    const [sizeMB, setSizeMB] = useState<number | null>(null);
    useEffect(() => void BackgroundRemover.getDownloadSizeMB().then(setSizeMB), []);
    useEffect(() => {
        let cancelled = false;
        void BackgroundRemover.isModelCached().then((cached) => {
            if (!cancelled) setHasModel(cached);
        });
        return () => {
            cancelled = true;
        };
    }, [status.state]);
    if (!entry) return null;
    const { background } = entry.edits;
    const change = (next: Partial<BackgroundEdit>) =>
        editImages("one", ({ edits }) => ({
            background: { ...edits.background, ...next },
        }));
    const loading = status.state === "loading" && background.removed;
    const { fill } = background;
    return (
        <>
            <Toggle
                icon={ImageOff}
                label={t.removeBg}
                hint={t.removeBgHint}
                checked={background.removed}
                disabled={!hasModel && !background.removed}
                onChange={(removed) => change({ removed })}
                onLabel={shell.on}
                offLabel={shell.off}
            />
            {hasModel === false && sizeMB !== null && !background.removed && (
                <>
                    <Note>{format(t.modelNeeded, { n: sizeMB })}</Note>
                    <HudButton icon={Download} className="w-full" onClick={() => change({ removed: true })}>
                        {format(t.downloadModel, { n: sizeMB })}
                    </HudButton>
                </>
            )}
            {loading && status.progress < 100 && (
                <div>
                    <Label right={<span className="font-mono text-xs">{Math.round(status.progress)}%</span>}>
                        {t.modelLoading}
                    </Label>
                    <div className="h-3.5 border border-line-2 bg-panel p-px" role="progressbar" aria-valuenow={Math.round(status.progress)} aria-label={t.modelLoading}>
                        <i
                            className="block h-full bg-acc transition-[width] [mask:repeating-linear-gradient(90deg,#000_0_7px,transparent_7px_9px)]"
                            style={{ width: `${status.progress}%` }}
                        />
                    </div>
                </div>
            )}
            {status.state === "error" && background.removed && <Note tone="err">{t.modelError}</Note>}
            {background.removed && (
                <>
                    <div>
                        <Label className="mb-1" right={<span className="font-mono text-[0.8125rem]">{background.softness} px</span>}>
                            {t.softness}
                        </Label>
                        <BlockSlider label={t.softness} max={20} value={background.softness} onChange={(softness) => change({ softness })} />
                    </div>
                    <div>
                        <Label>{t.fillBehind}</Label>
                        <Choice<BackgroundFill["kind"]>
                            label={t.fillBehind}
                            value={fill.kind}
                            onChange={(kind) =>
                                change({ fill: kind === "color" ? { kind, color: "#ffffff" } : { kind } })
                            }
                            options={[
                                { value: "transparent", label: t.transparent, icon: Grid2x2 },
                                { value: "color", label: t.color, icon: Palette },
                                { value: "blur", label: t.blur, icon: Droplets },
                            ]}
                            className="[&_button]:text-xs"
                        />
                    </div>
                    {fill.kind === "color" && (
                        <ColorPicker label={t.color} value={fill.color} onChange={(color) => change({ fill: { kind: "color", color } })} />
                    )}
                    {jpeg && fill.kind === "transparent" && (
                        <>
                            <Note tone="acc">{t.jpegWarning}</Note>
                            <HudButton size="sm" className="w-full" onClick={() => setOutput({ format: "png" })}>
                                {t.switchToPng}
                            </HudButton>
                        </>
                    )}
                </>
            )}
        </>
    );
}

const PAINT_ICONS: Record<PaintTool, LucideIcon> = { brush: Brush, eraser: Eraser, line: Slash, text: Type };

/** Looks of the selected text, or of the next one. */
function TextSettings({ text }: { text?: TextStyle }) {
    const t = useText(imageMessages);
    const shell = useText(shellMessages);
    const next = useUi((state) => state.textStyle);
    const { font, bold, align, look } = text ?? next;
    return (
        <>
            <Note>{text ? t.textSelected : t.textNew}</Note>
            <div>
                <Label>{t.textLook}</Label>
                <Choice
                    label={t.textLook}
                    value={look}
                    onChange={(value) => setText({ look: value })}
                    options={[
                        { value: "plain", label: t.lookPlain, icon: Type },
                        { value: "outline", label: t.lookOutline, icon: CaseSensitive },
                        { value: "plate", label: t.lookPlate, icon: RectangleEllipsis },
                    ]}
                    className="[&_button]:text-xs"
                />
            </div>
            <div>
                <Label>{t.font}</Label>
                <Segmented
                    label={t.font}
                    value={font}
                    onChange={(value) => setText({ font: value })}
                    options={(["sans", "serif", "mono"] as const).map((value) => ({
                        value,
                        label: <span className="text-sm tracking-normal normal-case" style={{ fontFamily: TEXT_FONTS[value] }}>{t[`font_${value}`]}</span>,
                    }))}
                />
            </div>
            <div className="flex items-center gap-4">
                <div className="min-w-0 flex-1">
                    <Toggle icon={Bold} label={t.bold} checked={bold} onChange={(value) => setText({ bold: value })} onLabel={shell.on} offLabel={shell.off} />
                </div>
                <div role="radiogroup" aria-label={t.align} className="flex gap-1">
                    {([["left", AlignLeft, t.alignLeft], ["center", AlignCenter, t.alignCenter], ["right", AlignRight, t.alignRight]] as const).map(([value, icon, label]) => (
                        <IconButton key={value} role="radio" aria-checked={align === value} icon={icon} label={label} active={align === value} onClick={() => setText({ align: value })} />
                    ))}
                </div>
            </div>
        </>
    );
}

function DrawingSection() {
    const t = useText(imageMessages);
    const entry = useActiveEntry();
    const { paintTool, paintColor, paintSize, textId, textSize } = useUi((state) => state);
    if (!entry) return null;
    const { strokes, past, future } = entry.edits;
    const toolNames = { brush: t.brush, eraser: t.eraser, line: t.line, text: t.text };
    const isText = paintTool === "text";
    const selected = isText ? strokes.find((stroke) => stroke.id === textId) : undefined;
    const size = isText ? (selected?.size ?? textSize) : paintSize;
    const range = isText ? TEXT_SIZE : PAINT_SIZE;
    // Shown and changed in whole pixels, kept as a part of the image's width.
    const pixels = {
        value: Math.max(1, Math.round(size * entry.width)),
        min: Math.max(1, Math.round(range.min * entry.width)),
        max: Math.max(2, Math.round(range.max * entry.width)),
    };
    const setPixels = (value: number | null) => {
        if (value === null) return;
        if (isText) setText({ size: value / entry.width });
        else uiStore.set({ paintSize: value / entry.width });
    };
    const color = selected?.color ?? paintColor;
    return (
        <>
            <div>
                <Label>{t.toolLabel}</Label>
                <Choice
                    label={t.toolLabel}
                    columns={4}
                    value={paintTool}
                    onChange={(tool) => openTool("draw", tool)}
                    options={[
                        { value: "brush", label: t.brush, icon: PAINT_ICONS.brush, hint: "B" },
                        { value: "line", label: t.line, icon: PAINT_ICONS.line, hint: "L" },
                        { value: "text", label: t.text, icon: PAINT_ICONS.text, hint: "T" },
                        { value: "eraser", label: t.eraser, icon: PAINT_ICONS.eraser, hint: "E" },
                    ]}
                />
            </div>
            {isText && <TextSettings text={selected?.text} />}
            <div>
                <Label
                    className="mb-1"
                    right={<NumberField label={`${t.size}, px`} suffix="px" {...pixels} onChange={setPixels} className="h-7 w-22" inputClassName="text-right" />}
                >
                    {t.size}
                </Label>
                <BlockSlider curved label={t.size} {...pixels} onChange={setPixels} />
            </div>
            {paintTool !== "eraser" && (
                <div>
                    <Label>{t.color}</Label>
                    <ColorPicker label={t.color} value={color} onChange={(value) => (isText ? setText({ color: value }) : uiStore.set({ paintColor: value }))} />
                </div>
            )}
            <div>
                <Label
                    right={
                        <span className="flex gap-1">
                            <IconButton icon={Undo2} label={`${t.undo} (Ctrl Z)`} disabled={past.length === 0} onClick={undoStroke} className="size-6.5" />
                            <IconButton icon={Redo2} label={`${t.redo} (Ctrl ⇧ Z)`} disabled={future.length === 0} onClick={redoStroke} className="size-6.5" />
                            <IconButton icon={Trash2} label={t.clear} disabled={strokes.length === 0} onClick={() => changeStrokes(() => [])} className="size-6.5" />
                        </span>
                    }
                >
                    {format(t.strokes, { n: strokes.length })}
                </Label>
                <ul className="max-h-40 space-y-1 overflow-y-auto">
                    {strokes.map((stroke, i) => {
                        const Icon = PAINT_ICONS[stroke.tool];
                        return (
                        <li key={stroke.id} className="flex h-7 items-center gap-2 border border-line-2 bg-card pl-2.5">
                            <Icon className="size-3.5 shrink-0 text-tx-3" />
                            {stroke.tool !== "eraser" && (
                                <i className="size-2.5 rounded-full border border-line-3" style={{ backgroundColor: stroke.color }} />
                            )}
                            {stroke.text ? (
                                <button
                                    type="button"
                                    disabled={stroke.hidden}
                                    onClick={() => selectText(stroke)}
                                    className={cn(
                                        "min-w-0 flex-1 truncate text-left text-xs",
                                        stroke.hidden ? "text-tx-3 line-through" : stroke.id === textId ? "text-acc-tx" : "text-tx hover:text-acc-tx",
                                    )}
                                >
                                    {stroke.text.value}
                                </button>
                            ) : (
                                <span className={cn("label flex-1 text-[0.625rem]", stroke.hidden ? "text-tx-3 line-through" : "text-tx-2")}>
                                    {String(i + 1).padStart(2, "0")} · {toolNames[stroke.tool]}
                                </span>
                            )}
                            <button
                                type="button"
                                aria-label={stroke.hidden ? t.showStroke : t.hideStroke}
                                title={stroke.hidden ? t.showStroke : t.hideStroke}
                                onClick={() =>
                                    updateStroke(stroke.id, (s) => ({ ...s, hidden: !s.hidden }))
                                }
                                className="flex size-7 items-center justify-center text-tx-3 hover:text-tx"
                            >
                                {stroke.hidden ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                            </button>
                            <button
                                type="button"
                                aria-label={t.deleteStroke}
                                title={t.deleteStroke}
                                onClick={() =>
                                    changeStrokes((all) => all.filter((s) => s.id !== stroke.id))
                                }
                                className="-ml-2 flex size-7 items-center justify-center text-tx-3 hover:text-err"
                            >
                                <Trash2 className="size-3.5" />
                            </button>
                        </li>
                        );
                    }).reverse()}
                </ul>
            </div>
        </>
    );
}

/** There is nowhere to scroll until the section has opened. */
const SECTION_OPENS_MS = 260;

/**
 * Recipe and all settings. On small screens the closed sheet shows only the
 * recipe ("peek"), and cropping or drawing only its own section ("focus").
 */
export function SettingsPanel({
    view = "column",
}: {
    view?: "column" | "sheet" | "peek" | "focus";
}) {
    const compact = view !== "column";
    const { locale } = useAppProvider();
    const KB = getKilobytes(locale);
    const t = useText(imageMessages);
    const settings = useImageStore((state) => state.settings);
    const entries = useImageStore((state) => state.entries);
    const entry = useActiveEntry();
    const section = useUi((state) => state.section);
    const names = useOutputNames();
    const panelRef = useRef<HTMLDivElement>(null);

    // The last section, and a long one: bring it up when a tool opens it.
    const isDrawing = section === "drawing";
    useEffect(() => {
        if (!isDrawing || view !== "column") return;
        const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const timer = setTimeout(
            () =>
                panelRef.current
                    ?.querySelector("h3 [aria-expanded=true]")
                    ?.scrollIntoView({ block: "start", behavior: isCalm ? "auto" : "smooth" }),
            SECTION_OPENS_MS,
        );
        return () => clearTimeout(timer);
    }, [isDrawing, view]);

    const isEmpty = entries.length === 0;
    const count = entries.filter(isIncluded).length;
    const selectable = entries.filter((item) => !item.unreadable).length;
    const nothingSelected = !isEmpty && count === 0;
    const edits = entry?.edits ?? NEW_EDITS;
    const quality = settings.mode === "manual" ? `${settings.quality}%` : settings.maxKB === null ? t.noLimit : `≤${settings.maxKB} ${KB}`;
    const limit = [settings.maxWidth, settings.maxHeight];
    const sizeValue = [
        edits.crop && t.cropMark,
        (limit[0] || limit[1]) && `≤${limit[0] ?? "…"}×${limit[1] ?? "…"}`,
    ].filter(Boolean);
    const renamed = settings.name || settings.prefix || settings.suffix || settings.tidy || entry?.customName;

    const sections: { id: SectionId; icon: LucideIcon; title: string; value: string; accent?: boolean; body: React.ReactNode }[] = [
        { id: "output", icon: FileImage, title: t.output, value: `${FORMAT_LABELS[settings.format]} · ${quality}`, accent: true, body: <OutputSection /> },
        { id: "size", icon: Crop, title: t.sizeCrop, value: sizeValue.join(" · ") || t.asOriginal, accent: sizeValue.length > 0, body: <SizeSection /> },
        { id: "names", icon: FilePen, title: t.names, value: (renamed && entry && names.get(entry.id)?.full) || t.originalNames, accent: Boolean(renamed), body: <NamesSection /> },
        { id: "corners", icon: SquareRoundCorner, title: t.corners, value: edits.cornerRadius === FULL_RADIUS ? t.full : `${edits.cornerRadius} px`, accent: edits.cornerRadius > 0, body: <CornersSection /> },
        { id: "background", icon: ImageOff, title: t.background, value: edits.background.removed ? t.removed : t.keep, accent: edits.background.removed, body: <BackgroundSection /> },
        { id: "drawing", icon: Brush, title: t.drawSection, value: edits.strokes.length > 0 ? String(edits.strokes.length) : t.none, accent: edits.strokes.length > 0, body: <DrawingSection /> },
    ];

    if (view === "focus") {
        const shown = sections.find(({ id }) => id === section) ?? sections[1];
        return (
            <section lang={locale} className="space-y-4">
                <h2 className="flex items-center gap-3 text-sm font-medium">
                    <shown.icon className="size-4 shrink-0 text-acc-tx" />
                    {shown.title}
                </h2>
                {shown.body}
            </section>
        );
    }

    return (
        <div ref={panelRef} lang={locale}>
            <div className="mb-3 flex h-7 items-center gap-4">
                <h2 className="label font-semibold">{t.recipe}</h2>
                <p className="truncate text-xs text-tx-3">
                    {isEmpty ? t.forNew : format(t.forSelected, { n: count })}
                </p>
                <button
                    type="button"
                    title={t.reset}
                    aria-label={t.reset}
                    onClick={resetAll}
                    className="ml-auto flex size-7 items-center justify-center text-tx-2 hover:text-tx"
                >
                    <RotateCcw className="size-3.5" />
                </button>
                {compact && (
                    <button
                        type="button"
                        aria-label={t.settings}
                        aria-expanded={view === "sheet"}
                        onClick={() => uiStore.set({ sheetOpen: view === "peek" })}
                        className="-ml-3 flex size-8 items-center justify-center text-tx-2 hover:text-tx"
                    >
                        <ChevronDown className={cn("size-4.5", view === "peek" && "rotate-180")} />
                    </button>
                )}
            </div>
            <RecipeTiles compact={compact} disabled={nothingSelected} />
            {view !== "peek" && !nothingSelected && <RecipeActions />}
            {nothingSelected && view !== "peek" && (
                <div className="mt-3 space-y-3">
                    <Note tone="acc">{t.nothingSelected}</Note>
                    {selectable > 0 && (
                        <HudButton size="sm" className="w-full" onClick={() => selectAll()}>
                            {t.selectAll}
                        </HudButton>
                    )}
                </div>
            )}
            {view !== "peek" && <div className={cn("mt-3", nothingSelected && "opacity-60")}>
                {sections.map(({ id, icon, title, value, accent, body }) => {
                    // Everything but the output settings needs an image.
                    const disabled = nothingSelected || (isEmpty && id !== "output");
                    return (
                        <Section
                            key={id}
                            icon={icon}
                            title={title}
                            value={nothingSelected ? "–" : value}
                            accent={accent}
                            disabled={disabled}
                            open={!disabled && section === id}
                            onToggle={() => toggleSection(id)}
                        >
                            {body}
                        </Section>
                    );
                })}
            </div>}
            {isEmpty && view !== "peek" && <p className="border-t border-line pt-3 text-xs text-tx-3">{t.pickNow}</p>}
        </div>
    );
}
