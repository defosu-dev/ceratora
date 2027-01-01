"use client";

import { toWebp } from "@/lib/image/webp";
import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { ColorPicker } from "@/app/[locale]/_components/ColorPicker";
import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { BlockSlider, Choice, Field, HudButton, IconButton, Label, Note, Segmented } from "@/components/hud";
import { parseColor, toHex } from "@/lib/code/color";
import { setFaviconFile } from "@/lib/code/pending";
import { drawArtwork, drawIco } from "@/lib/code/raster";
import { openText, setText, useFileName, useToolSettings, useToolText } from "@/lib/code/store";
import {
    cleanSvg,
    countScripts,
    getRemovedLines,
    getSvgBlob,
    getSvgColors,
    getSvgSize,
    replaceSvgColor,
    setSvgSize,
    SvgError,
} from "@/lib/code/svg";
import { countLines, getByteLength, getOffset } from "@/lib/code/text";
import { downloadBlob, downloadText, formatBytes, formatChange, getChange } from "@/lib/files";
import { format, plural } from "@/lib/i18n";
import { codeMessages, svgMessages } from "@/lib/i18n/code";
import {
    AlignLeft,
    AppWindow,
    ArrowRight,
    Camera,
    CodeXml,
    Copy,
    Download,
    Globe,
    Grid2x2,
    ImageDown,
    Link2,
    Link2Off,
    Minimize2,
    Palette,
    PanelTop,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { useAsync } from "../_hooks/useAsync";
import { useBlobUrl } from "../_hooks/useBlobUrl";
import { ArtView } from "../_components/ArtView";
import { CodeEditor, type LineTone, MARKS } from "../_components/CodeEditor";
import { InputActions, Placeholder, ProblemCards } from "../_components/parts";
import { Sheet, SheetButton, SplitPanes } from "../_components/Sheet";
import { Switch } from "../_components/Switch";
import { type FrameSection, ToolFrame } from "../_components/ToolFrame";

type ImageFormat = "png" | "webp" | "jpg" | "ico";

const DEFAULTS = {
    mode: "edit" as "edit" | "export",
    removeEditorData: true,
    roundNumbers: true,
    keepViewBox: true,
    pretty: false,
    format: "png" as ImageFormat,
    /** The longer side of the image. */
    side: 512,
    padding: 0,
    background: null as string | null,
    tint: null as string | null,
};
const SIDES = [64, 128, 256, 512, 1024];
const MAX_SIDE = 8192;
const MAX_ICO = 256;
const MIME: Record<Exclude<ImageFormat, "ico">, string> = {
    png: "image/png",
    webp: "image/webp",
    jpg: "image/jpeg",
};

/** A number that may be empty while it's typed. */
function SizeField({ label, suffix, value, onChange, disabled }: { label: string; suffix: string; value: number; onChange: (value: number) => void; disabled?: boolean }) {
    const [draft, setDraft] = useState<string | null>(null);
    return (
        <Field
            label={label}
            suffix={suffix}
            inputMode="numeric"
            disabled={disabled}
            className="flex-1"
            value={draft ?? String(value)}
            onChange={(e) => {
                const text = e.target.value.replace(/\D/g, "");
                setDraft(text);
                const next = Number(text);
                if (next >= 1 && next <= MAX_SIDE) onChange(next);
            }}
            onBlur={() => setDraft(null)}
        />
    );
}

export function SvgTool() {
    const { locale } = useAppProvider();
    const code = useText(codeMessages);
    const t = useText(svgMessages);
    const copy = useCopy();
    const [text, changeText] = useToolText("svg");
    const fileName = useFileName("svg");
    const [settings, setSettings] = useToolSettings("svg", DEFAULTS);
    const { mode, removeEditorData, roundNumbers, keepViewBox, pretty, side, padding, background, tint } = settings;
    const isExport = mode === "export";
    /** Width and height that don't follow the drawing. */
    const [ownSize, setOwnSize] = useState<{ width: number; height: number } | null>(null);
    const [reveal, setReveal] = useState<{ line: number; key: number } | null>(null);

    const cleaned = useAsync(
        JSON.stringify([text, removeEditorData, roundNumbers, keepViewBox, pretty]),
        text.trim() ? () => cleanSvg(text, { removeEditorData, roundNumbers, keepViewBox, pretty }) : null,
    );
    const output = cleaned.value ?? "";
    const problem = useMemo(() => {
        if (!cleaned.error) return null;
        if (!(cleaned.error instanceof SvgError)) return { line: 1, column: 1, text: code.loadFailed };
        return { ...cleaned.error.problem, text: cleaned.error.problem.message };
    }, [cleaned.error, code]);
    const size = useMemo(() => getSvgSize(text) ?? { width: 24, height: 24, viewBox: null }, [text]);
    const colors = useMemo(() => getSvgColors(text), [text]);
    const scripts = useMemo(() => countScripts(text), [text]);
    const removed = useMemo(() => (problem ? [] : getRemovedLines(text)), [problem, text]);
    const tones = useMemo(
        () => new Map<number, LineTone>((problem ? [problem.line] : removed).map((line) => [line, "err"])),
        [problem, removed],
    );
    const marks = useMemo(() => {
        if (!problem) return [];
        const start = getOffset(text, problem);
        return [{ start, end: start + 1, className: MARKS.error }];
    }, [problem, text]);
    const previewBlob = useMemo(() => (output ? getSvgBlob(output) : null), [output]);
    const previewUrl = useBlobUrl(previewBlob);

    const ratio = size.width / size.height;
    const isIco = settings.format === "ico";
    const longest = isIco ? Math.min(side, MAX_ICO) : side;
    const target = isIco
        ? { width: longest, height: longest }
        : (ownSize ?? {
              width: Math.max(1, Math.round(ratio >= 1 ? longest : longest * ratio)),
              height: Math.max(1, Math.round(ratio >= 1 ? longest / ratio : longest)),
          });
    const drawOptions = {
        ...target,
        padding,
        background: background ?? (settings.format === "jpg" ? "#ffffff" : null),
        tint,
    };
    const image = useAsync(
        JSON.stringify([output, settings.format, drawOptions]),
        isExport && output && !cleaned.pending
            ? async () => {
                  const artwork = { svg: output };
                  if (isIco) return drawIco(artwork, [longest], drawOptions);
                  const canvas = await drawArtwork(artwork, drawOptions);
                  if (settings.format === "webp") return toWebp(canvas, 0.92);
                  return canvas.convertToBlob({ type: MIME[settings.format as "png"], quality: 0.92 });
              }
            : null,
        200,
    );
    const imageUrl = useBlobUrl(image.value);

    const name = fileName?.replace(/\.[^.]*$/, "") || "image";
    const formatName = { png: "PNG", webp: "WebP", jpg: "JPG", ico: "ICO" }[settings.format];
    const imageName = `${name}.${settings.format}`;
    const inBytes = getByteLength(text);
    const outBytes = getByteLength(output);
    const change = getChange(inBytes, outBytes);
    const changeTag = { tone: change < 0 ? ("ok" as const) : ("mute" as const), text: formatChange(change) };
    const hasOutput = output !== "" && !problem;
    const dimensions = `${target.width} × ${target.height}`;

    const receive = (value: string, itsName?: string) => {
        setOwnSize(null);
        openText("svg", { input: value }, itsName);
    };
    const copyImage = async () => {
        try {
            // Browsers only copy PNG.
            const canvas = await drawArtwork({ svg: output }, drawOptions);
            await navigator.clipboard.write([new ClipboardItem({ "image/png": await canvas.convertToBlob() })]);
            toast.success(code.copy, { toastId: "copied" });
        } catch {
            toast.error(code.clipboardBlocked);
        }
    };

    const editSections: FrameSection[] = [
        {
            id: "clean",
            title: t.cleanUp,
            value: pretty ? code.format : code.minify,
            accent: true,
            body: (
                <>
                    <Switch label={t.editorData} hint={t.editorDataHint} checked={removeEditorData} onChange={(next) => setSettings({ removeEditorData: next })} />
                    <Switch label={t.round} hint={t.roundHint} checked={roundNumbers} onChange={(next) => setSettings({ roundNumbers: next })} />
                    <Switch label={t.viewBox} hint={t.viewBoxHint} checked={keepViewBox} onChange={(next) => setSettings({ keepViewBox: next })} />
                    {scripts > 0 && <Note tone="acc">{t.scriptRemoved}</Note>}
                    <div>
                        <Label>{t.codeOutput}</Label>
                        <Segmented
                            label={t.codeOutput}
                            value={pretty ? "format" : "minify"}
                            onChange={(next) => setSettings({ pretty: next === "format" })}
                            options={[
                                { value: "format", label: code.format, icon: AlignLeft },
                                { value: "minify", label: code.minify, icon: Minimize2 },
                            ]}
                        />
                    </div>
                </>
            ),
        },
        {
            id: "colors",
            title: t.colors,
            value: plural(locale, colors.length, t.colorCount),
            accent: colors.length > 0,
            body:
                colors.length === 0 ? (
                    <p className="text-xs text-tx-3">{t.noColors}</p>
                ) : (
                    <ul className="space-y-1.5">
                        {colors.slice(0, 24).map((color, i) => {
                            const parsed = parseColor(color);
                            const hex = parsed ? toHex({ ...parsed, a: 1 }) : "#000000";
                            return (
                                // The place in the list stays while the colour changes.
                                <li key={i}>
                                    <label className="flex h-8 cursor-pointer items-center gap-3 border border-line-2 px-2 hover:border-line-3">
                                        <span className="relative size-5 border border-line-3" style={{ backgroundColor: color }}>
                                            <input
                                                type="color"
                                                aria-label={`${t.color}: ${color}`}
                                                value={hex}
                                                onChange={(e) => changeText(replaceSvgColor(text, color, e.target.value))}
                                                className="absolute inset-0 size-full cursor-pointer opacity-0"
                                            />
                                        </span>
                                        <span className="truncate font-mono text-xs">{color}</span>
                                    </label>
                                </li>
                            );
                        })}
                    </ul>
                ),
        },
        {
            id: "size",
            title: t.size,
            value: text ? `${size.width} × ${size.height}` : undefined,
            accent: true,
            body: (
                <>
                    <div className="flex items-center gap-2">
                        <SizeField label={t.width} suffix="W" disabled={!text} value={size.width} onChange={(width) => changeText(setSvgSize(text, width, Math.round((width / ratio) * 100) / 100))} />
                        <Link2 className="size-4 text-tx-3" />
                        <SizeField label={t.height} suffix="H" disabled={!text} value={size.height} onChange={(height) => changeText(setSvgSize(text, Math.round(height * ratio * 100) / 100, height))} />
                    </div>
                    <p className="text-xs text-tx-3">{t.sharp}</p>
                </>
            ),
        },
    ];
    const exportSections: FrameSection[] = [
        {
            id: "image",
            title: t.image,
            value: `${formatName} · ${dimensions}`,
            accent: true,
            body: (
                <>
                    <Choice<ImageFormat>
                        label={code.format}
                        columns={4}
                        value={settings.format}
                        onChange={(next) => setSettings({ format: next })}
                        options={[
                            { value: "png", label: "PNG", icon: Grid2x2, hint: t.alpha },
                            { value: "webp", label: "WebP", icon: Globe, hint: t.smaller },
                            { value: "jpg", label: "JPG", icon: Camera, hint: t.noAlpha },
                            { value: "ico", label: "ICO", icon: AppWindow, hint: t.windows },
                        ]}
                    />
                    <div>
                        <Label>{t.size} · px</Label>
                        <Choice
                            label={t.size}
                            columns={5}
                            value={ownSize && !isIco ? null : String(longest)}
                            onChange={(next) => {
                                setOwnSize(null);
                                setSettings({ side: Number(next) });
                            }}
                            options={SIDES.filter((value) => !isIco || value <= MAX_ICO).map((value) => ({ value: String(value), label: value }))}
                            className="[&_button]:text-xs"
                        />
                        <div className="mt-2 flex items-center gap-2">
                            <SizeField
                                label={t.width}
                                suffix="W"
                                value={target.width}
                                onChange={(width) => {
                                    if (ownSize && !isIco) setOwnSize({ ...ownSize, width });
                                    else setSettings({ side: isIco ? Math.min(MAX_ICO, width) : Math.round(ratio >= 1 ? width : width / ratio) });
                                }}
                            />
                            <IconButton
                                icon={ownSize ? Link2Off : Link2}
                                label={t.original}
                                active={!ownSize}
                                disabled={isIco}
                                onClick={() => setOwnSize(ownSize ? null : target)}
                            />
                            <SizeField
                                label={t.height}
                                suffix="H"
                                value={target.height}
                                onChange={(height) => {
                                    if (ownSize && !isIco) setOwnSize({ ...ownSize, height });
                                    else setSettings({ side: isIco ? Math.min(MAX_ICO, height) : Math.round(ratio >= 1 ? height * ratio : height) });
                                }}
                            />
                        </div>
                    </div>
                    <div>
                        <Label right={<span className="font-mono text-xs font-medium">{Math.round(padding * 100)}%</span>}>{t.padding}</Label>
                        <BlockSlider label={t.padding} max={40} value={Math.round(padding * 100)} onChange={(next) => setSettings({ padding: next / 100 })} />
                    </div>
                    {isIco && <Note>{t.icoNote}</Note>}
                    {settings.format === "jpg" && !background && <Note>{t.jpgNote}</Note>}
                </>
            ),
        },
        {
            id: "background",
            title: t.background,
            value: background ? background.toUpperCase() : settings.format === "jpg" ? "#FFFFFF" : t.transparent,
            accent: true,
            body: (
                <>
                    <Segmented
                        label={t.background}
                        value={background ? "color" : "none"}
                        onChange={(next) => setSettings({ background: next === "color" ? "#ffffff" : null })}
                        options={[
                            { value: "none", label: t.transparent, icon: Grid2x2 },
                            { value: "color", label: t.color, icon: Palette },
                        ]}
                    />
                    {background && <ColorPicker label={t.background} value={background} onChange={(next) => setSettings({ background: next })} />}
                </>
            ),
        },
        {
            id: "recolor",
            title: t.recolor,
            value: tint ? tint.toUpperCase() : t.off,
            accent: true,
            body: (
                <>
                    <Switch label={t.recolor} hint={t.recolorHint} checked={tint !== null} onChange={(next) => setSettings({ tint: next ? "#ff5b1f" : null })} />
                    {tint && <ColorPicker label={t.recolor} value={tint} onChange={(next) => setSettings({ tint: next })} />}
                    <Link
                        href={`/${locale}/code-tools/favicon`}
                        onClick={() => {
                            if (!text) return;
                            setFaviconFile(null);
                            openText("favicon", { input: text }, fileName);
                        }}
                        className="flex items-center gap-3 rounded-sm border border-line-2 bg-card px-3 py-2.5 hover:border-line-3"
                    >
                        <PanelTop className="size-4 text-tx-2" />
                        <span className="min-w-0 flex-1">
                            <span className="block text-[0.8125rem] font-medium">{t.needFavicon}</span>
                            <span className="block text-xs text-tx-3">{t.needFaviconHint}</span>
                        </span>
                        <ArrowRight className="size-4 text-acc-tx" />
                    </Link>
                </>
            ),
        },
    ];

    const inputActions = (
        <InputActions accept=".svg,image/svg+xml" onText={receive} onClear={text ? () => setText("svg", "") : undefined} />
    );
    const codeSheet = (
        <Sheet
            tag={t.code}
            error={problem !== null}
            meta={text ? `${fileName ? `${fileName} · ` : ""}${formatBytes(inBytes, locale)}` : code.empty}
            actions={inputActions}
        >
            <CodeEditor
                label={t.code}
                value={text}
                onChange={changeText}
                language="markup"
                placeholder={t.placeholder}
                lineTones={tones}
                marks={marks}
                reveal={reveal}
            />
        </Sheet>
    );

    return (
        <ToolFrame
            tool="svg"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "edit", icon: CodeXml, label: t.edit, hint: t.editHint },
                { id: "export", icon: ImageDown, label: t.exportMode, hint: t.exportHint },
            ]}
            onText={receive}
            recent={{ title: fileName ?? "svg", info: hasOutput && !cleaned.pending ? formatBytes(outBytes, locale) : null }}
            sections={isExport ? exportSections : editSections}
            summary={
                isExport
                    ? {
                          label: code.youGet,
                          value: hasOutput && image.value ? formatBytes(image.value.size, locale) : "–",
                          hint: hasOutput ? `${imageName} · ${dimensions}` : code.waiting,
                      }
                    : problem
                      ? { label: code.problems, value: "1", tone: "err", hint: code.pausedTitle, meter: { value: 0, tone: "err" } }
                      : {
                            label: code.youGet,
                            value: hasOutput ? formatBytes(outBytes, locale) : "–",
                            hint: hasOutput ? format(code.fromSize, { size: formatBytes(inBytes, locale) }) : code.waiting,
                            tag: hasOutput ? changeTag : undefined,
                            meter: { value: hasOutput ? outBytes / inBytes : 0, tone: "ok" },
                        }
            }
            buttons={
                isExport ? (
                    <>
                        <HudButton kind="dashed" size="lg" icon={Copy} disabled={!hasOutput} onClick={() => void copyImage()}>
                            {t.copyImage}
                        </HudButton>
                        <HudButton kind="primary" size="lg" icon={Download} disabled={!hasOutput || !image.value || image.pending} onClick={() => downloadBlob(image.value!, imageName)}>
                            {format(t.downloadAs, { format: formatName })}
                        </HudButton>
                    </>
                ) : (
                    <>
                        <HudButton kind="dashed" size="lg" icon={Download} disabled={!hasOutput} onClick={() => downloadText(output, `${name}.svg`, "image/svg+xml")}>
                            {code.download}
                        </HudButton>
                        <HudButton kind="primary" size="lg" icon={Copy} disabled={!hasOutput} onClick={() => copy(output)}>
                            {t.copyClean}
                        </HudButton>
                    </>
                )
            }
            readout={
                isExport
                    ? {
                          before: [t.from, text ? `${fileName ?? "SVG"} · ${size.width} × ${size.height}` : "–"],
                          after: [formatName, hasOutput && image.value ? `${dimensions} · ${formatBytes(image.value.size, locale)}` : "–"],
                          hint: { text: t.sharp, key: "SVG" },
                      }
                    : problem
                      ? undefined
                      : {
                            before: [t.original, text ? formatBytes(inBytes, locale) : "–"],
                            after: [t.cleaned, hasOutput ? formatBytes(outBytes, locale) : "–"],
                            tag: hasOutput ? changeTag : undefined,
                            hint: scripts > 0 ? { text: format(t.scriptCount, { n: scripts }), key: "!" } : undefined,
                        }
            }
        >
            {isExport ? (
                <Sheet
                    tag={t.image}
                    focus={hasOutput}
                    meta={text ? `${imageName} · ${t.whatYouGet}` : code.empty}
                    className="h-[56dvh] lg:h-auto lg:min-h-0 lg:flex-1"
                    actions={inputActions}
                >
                    {hasOutput ? (
                        <ArtView url={imageUrl} {...target} showSize padding={padding} />
                    ) : (
                        <Placeholder paused={problem !== null} title={problem ? code.pausedTitle : t.placeholder} hint={problem?.text} />
                    )}
                </Sheet>
            ) : (
                <SplitPanes
                    showSecond={hasOutput}
                    tabs={[`${t.code} · ${text ? plural(locale, countLines(text), code.lineCount) : code.empty}`, t.preview]}
                    first={codeSheet}
                    second={
                        <Sheet
                            tag={t.preview}
                            focus={hasOutput}
                            meta={hasOutput ? `${size.width} × ${size.height} px` : code.empty}
                            actions={<SheetButton icon={Copy} label={t.copyClean} disabled={!hasOutput} onClick={() => copy(output)} />}
                        >
                            {hasOutput ? (
                                <ArtView url={previewUrl} width={size.width} height={size.height} label={size.viewBox ? `viewBox ${size.viewBox}` : undefined} />
                            ) : (
                                <Placeholder paused={problem !== null} title={problem ? code.pausedTitle : code.waiting} hint={problem ? code.pausedHint : undefined} />
                            )}
                        </Sheet>
                    }
                />
            )}
            {problem && !isExport && (
                <ProblemCards problems={[problem]} onOpen={(item) => setReveal({ line: item.line, key: Date.now() })} />
            )}
        </ToolFrame>
    );
}
