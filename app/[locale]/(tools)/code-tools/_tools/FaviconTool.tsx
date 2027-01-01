"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { ColorPicker } from "@/app/[locale]/_components/ColorPicker";
import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { BlockSlider, Brackets, Field, HudButton, Label, Note } from "@/components/hud";
import {
    buildPack,
    drawAppIcon,
    drawTabIcon,
    type FaviconOptions,
    getHeadCode,
    ICO_SIZES,
    SAFE_ZONE,
    zipPack,
} from "@/lib/code/favicon";
import { pendingStore, setFaviconFile } from "@/lib/code/pending";
import type { Artwork } from "@/lib/code/raster";
import { openText, useFileName, useToolSettings, useToolText } from "@/lib/code/store";
import { getSvgBlob } from "@/lib/code/svg";
import { downloadBlob, formatBytes } from "@/lib/files";
import { plural } from "@/lib/i18n";
import { codeMessages, faviconMessages, svgMessages } from "@/lib/i18n/code";
import { useStore } from "@/lib/store";
import { getAlt } from "@/lib/site";
import { cn } from "@/lib/utils";
import { AppWindow, Copy, FolderOpen, Package, Replace } from "lucide-react";
import { useMemo, useRef } from "react";
import { useAsync } from "../_hooks/useAsync";
import { useBlobUrl } from "../_hooks/useBlobUrl";
import { CodeEditor } from "../_components/CodeEditor";
import { useShortcut } from "../_components/parts";
import { Sheet, SheetButton } from "../_components/Sheet";
import { Switch } from "../_components/Switch";
import { ToolFrame } from "../_components/ToolFrame";

const DEFAULTS = {
    mode: "pack" as "pack" | "ico",
    background: "#ffffff",
    fillTabs: false,
    padding: 0.12,
    appName: "",
    themeColor: "#ffffff",
    manifest: true,
};
const SMALL_SOURCE = 512;
const APP_SIZES = [180, 192, 512];
/** App icons are too big to show as they are. */
const APP_SHOWN = 56;

/** One size of the icon in its tile. */
function SizeTile({ size, name, tag, blob, shown, mask }: { size: number; name: string; tag?: string; blob: Blob | null; shown: number; mask?: boolean }) {
    const url = useBlobUrl(blob);
    return (
        <li className="flex min-h-28 min-w-0 flex-col rounded-md border border-line-2 bg-card p-1.5">
            <div className="flex flex-1 items-center justify-center rounded-sm border border-line bg-raise">
                <span className="relative" style={{ width: shown, height: shown }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {url && <img src={url} alt={getAlt(`Favicon ${size} × ${size}`)} className="size-full" />}
                    {url && mask && (
                        <i
                            aria-hidden
                            className="absolute rounded-full border border-dashed border-white mix-blend-difference"
                            style={{ inset: `${((1 - SAFE_ZONE) / 2) * 100}%` }}
                        />
                    )}
                </span>
            </div>
            <p className="flex flex-wrap items-baseline justify-between gap-x-2 px-1 pt-2 pb-0.5">
                <span className="font-mono text-[0.8125rem] font-medium">{size}</span>
                <span className="label truncate text-[0.5625rem] text-tx-3 max-sm:order-last max-sm:basis-full sm:min-w-0 sm:flex-1">{name}</span>
                {tag && <span className="label text-[0.5625rem] text-acc-tx">{tag}</span>}
            </p>
        </li>
    );
}

function BrowserTab({ blob, title, name, isDark }: { blob: Blob | null; title: string; name: string; isDark: boolean }) {
    const url = useBlobUrl(blob);
    return (
        <div className={cn("flex h-11 items-end rounded-md px-2", isDark ? "bg-[#202124] text-[#e8eaed]" : "bg-[#dee1e6] text-[#202124]")}>
            <span className={cn("flex h-9 max-w-58 min-w-0 flex-[2] items-center gap-2.5 rounded-t-md px-3 text-xs", isDark ? "bg-[#35363a]" : "bg-white")}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {url ? <img src={url} alt={getAlt("Favicon")} className="size-4" /> : <i className="size-4 rounded-full bg-current opacity-20" />}
                <span className="truncate">{title}</span>
            </span>
            <span className="ml-auto truncate pb-3 pl-2 text-[0.6875rem] opacity-80">{name}</span>
        </div>
    );
}

export function FaviconTool() {
    const { locale } = useAppProvider();
    const code = useText(codeMessages);
    const t = useText(faviconMessages);
    const svg = useText(svgMessages);
    const copy = useCopy();
    const [text] = useToolText("favicon");
    const svgName = useFileName("favicon");
    const file = useStore(pendingStore, (state) => state.favicon);
    const [settings, setSettings] = useToolSettings("favicon", DEFAULTS);
    const { mode, background, fillTabs, padding, appName, themeColor, manifest } = settings;
    const isPack = mode === "pack";
    const input = useRef<HTMLInputElement>(null);

    const artwork = useMemo<Artwork | null>(
        () => (file ? { file } : text.trim() ? { svg: text } : null),
        [file, text],
    );
    const sourceKey = file ? `${file.name}/${file.size}/${file.lastModified}` : text;
    const options: FaviconOptions = { background, fillTabs, padding, themeColor, manifest, appName: appName.trim() || t.sample };
    const isVector = !file && artwork !== null;

    const sourceUrl = useBlobUrl(useMemo(() => file ?? (text.trim() ? getSvgBlob(text) : null), [file, text]));
    const sourceSize = useAsync(
        file ? sourceKey : "",
        file
            ? async () => {
                  const bitmap = await createImageBitmap(file);
                  const { width, height } = bitmap;
                  bitmap.close();
                  return Math.min(width, height);
              }
            : null,
        0,
    );
    const icons = useAsync(
        JSON.stringify([sourceKey, background, fillTabs, padding]),
        artwork &&
            (() =>
                Promise.all([
                    ...ICO_SIZES.map((size) => drawTabIcon(artwork, size, options)),
                    ...APP_SIZES.map((size) => drawAppIcon(artwork, size, options)),
                ])),
    );
    const pack = useAsync(
        JSON.stringify([sourceKey, options]),
        artwork &&
            (async () => {
                const files = await buildPack(artwork, options);
                return { files, zip: await zipPack(files) };
            }),
        400,
    );
    const hasFailed = icons.error !== null;
    const files = pack.value?.files ?? [];
    const ico = files.find(({ name }) => name === "favicon.ico");
    const result = isPack ? pack.value?.zip : ico?.blob;
    const isReady = result !== undefined && !pack.pending && !hasFailed;
    const icon = (index: number) => icons.value?.[index] ?? null;

    const head = isPack
        ? getHeadCode(options, isVector && !fillTabs, t.pasteInHead)
        : `<!-- ${t.pasteInHead} -->\n<link rel="icon" href="/favicon.ico" sizes="32x32">`;
    const tagCount = head.split("\n").length - 1;

    const receiveText = (value: string, name?: string) => {
        setFaviconFile(null);
        openText("favicon", { input: value }, name);
    };
    const receiveFile = async (next: File) => {
        if (next.type === "image/svg+xml" || /\.svg$/i.test(next.name)) receiveText(await next.text(), next.name);
        else setFaviconFile(next);
    };
    const copyHead = () => void copy(head);
    useShortcut("KeyC", copyHead);

    const tabNames = [t.tab, t.tab2x, svg.windows];
    const appNames = ["iOS", "Android", t.maskable];

    return (
        <ToolFrame
            tool="favicon"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "pack", icon: Package, label: t.pack, hint: t.packHint },
                { id: "ico", icon: AppWindow, label: t.icoOnly, hint: ICO_SIZES.join(" · ") },
            ]}
            onText={receiveText}
            onFile={(next) => void receiveFile(next)}
            recent={{ title: svgName ?? "SVG", info: isVector && isReady ? plural(locale, files.length, t.fileCount) : null }}
            sections={[
                {
                    id: "background",
                    title: t.background,
                    value: fillTabs ? background.toUpperCase() : svg.transparent,
                    accent: true,
                    body: (
                        <>
                            <div>
                                <Label>{t.backgroundColor}</Label>
                                <ColorPicker label={t.backgroundColor} value={background} onChange={(next) => setSettings({ background: next })} />
                            </div>
                            <Switch label={t.fillTabs} hint={t.fillTabsHint} checked={fillTabs} onChange={(next) => setSettings({ fillTabs: next })} />
                        </>
                    ),
                },
                ...(isPack
                    ? [
                          {
                              id: "apps" as const,
                              title: t.appIcons,
                              value: `${Math.round(padding * 100)}%`,
                              accent: true,
                              body: (
                                  <>
                                      <div>
                                          <Label right={<span className="font-mono text-xs font-medium">{Math.round(padding * 100)}%</span>}>{t.padding}</Label>
                                          <BlockSlider label={t.padding} max={40} value={Math.round(padding * 100)} onChange={(next) => setSettings({ padding: next / 100 })} />
                                      </div>
                                      <div>
                                          <Label>{t.appName}</Label>
                                          <Field label={t.appName} placeholder={t.sample} value={appName} onChange={(e) => setSettings({ appName: e.target.value })} />
                                      </div>
                                      <div>
                                          <Label>{t.themeColor}</Label>
                                          <ColorPicker label={t.themeColor} value={themeColor} onChange={(next) => setSettings({ themeColor: next })} />
                                      </div>
                                      <Switch label={t.manifest} hint={t.manifestHint} checked={manifest} onChange={(next) => setSettings({ manifest: next })} />
                                  </>
                              ),
                          },
                          {
                              id: "files" as const,
                              title: t.files,
                              value: files.length > 0 ? plural(locale, files.length, t.fileCount) : undefined,
                              accent: true,
                              body: (
                                  <ul>
                                      {files.map(({ name, blob }) => (
                                          <li key={name}>
                                              <button
                                                  type="button"
                                                  title={code.download}
                                                  onClick={() => downloadBlob(blob, name)}
                                                  className="flex h-8 w-full items-center justify-between gap-3 border-b border-line font-mono text-xs hover:text-acc-tx"
                                              >
                                                  <span className="truncate">{name}</span>
                                                  <span className="shrink-0 text-tx-3">{formatBytes(blob.size, locale)}</span>
                                              </button>
                                          </li>
                                      ))}
                                  </ul>
                              ),
                          },
                      ]
                    : []),
            ]}
            summary={{
                label: code.youGet,
                value: isReady ? formatBytes(result.size, locale) : pack.pending ? code.working : "–",
                hint: hasFailed ? t.unreadable : isReady ? (isPack ? plural(locale, files.length, t.fileCount) : `favicon.ico · ${ICO_SIZES.join(", ")}`) : "PNG, JPG, WebP, SVG",
                ...(hasFailed && { tone: "err" as const }),
            }}
            buttons={
                <>
                    <HudButton kind="dashed" size="lg" icon={Copy} onClick={copyHead}>
                        {t.copyHead}
                    </HudButton>
                    <HudButton
                        kind="primary"
                        size="lg"
                        icon={isPack ? Package : AppWindow}
                        disabled={!isReady}
                        onClick={() => result && downloadBlob(result, isPack ? "favicon.zip" : "favicon.ico")}
                    >
                        {isPack ? t.downloadPack : t.downloadIco}
                    </HudButton>
                </>
            }
            readout={{
                before: isPack ? [t.pack, isReady ? `${plural(locale, files.length, t.fileCount)} · ${formatBytes(result.size, locale)}` : "–"] : [t.source, file?.name ?? svgName ?? "–"],
                after: ["favicon.ico", ICO_SIZES.join(" + ")],
                hint: { text: t.copyHead, key: "Ctrl ⇧ C" },
            }}
        >
            <div className="flex min-h-0 flex-1 flex-col gap-4">
                <div className="grid shrink-0 gap-4 lg:grid-cols-[11rem_minmax(0,1fr)]">
                    <section aria-label={t.source} className={cn("relative flex min-h-45 flex-col rounded-md border bg-card", hasFailed ? "border-err/60" : "border-acc/55")}>
                        <Brackets size={8} offset={5} className={hasFailed ? "text-err" : undefined} />
                        <button
                            type="button"
                            onClick={() => input.current?.click()}
                            className="checker flex min-h-32 flex-1 flex-col items-center justify-center gap-2 rounded-t-md p-5 text-center"
                        >
                            {sourceUrl && !hasFailed ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={sourceUrl} alt={getAlt(t.source)} className="size-30 object-contain" />
                            ) : (
                                <>
                                    <FolderOpen className="size-6 text-acc-tx" />
                                    <span className="text-xs">{code.openFile}</span>
                                </>
                            )}
                        </button>
                        <div className="flex items-center gap-2 border-t border-line-2 px-3 py-2">
                            <div className="min-w-0 flex-1">
                                <p className="label text-[0.5625rem] text-acc-tx">{t.source}</p>
                                <p className="truncate font-mono text-xs">{file?.name ?? svgName ?? (text ? "SVG" : "PNG, JPG, SVG")}</p>
                            </div>
                            <SheetButton icon={Replace} label={t.replace} onClick={() => input.current?.click()} />
                        </div>
                        <input
                            ref={input}
                            type="file"
                            accept="image/*,.svg"
                            aria-label={t.source}
                            className="hidden"
                            onChange={(e) => {
                                const next = e.target.files?.[0];
                                e.target.value = "";
                                if (next) void receiveFile(next);
                            }}
                        />
                    </section>
                    <ul className="grid grid-cols-3 gap-2">
                        {ICO_SIZES.map((size, i) => (
                            <SizeTile key={size} size={size} name={tabNames[i]} tag=".ico" blob={icon(i)} shown={size} />
                        ))}
                        {isPack &&
                            APP_SIZES.map((size, i) => (
                                <SizeTile key={size} size={size} name={appNames[i]} blob={icon(ICO_SIZES.length + i)} shown={APP_SHOWN} mask={size === 512} />
                            ))}
                    </ul>
                </div>
                {hasFailed && <Note tone="err">{t.unreadable}</Note>}
                {file && sourceSize.value !== null && sourceSize.value < SMALL_SOURCE && <Note tone="acc">{t.small}</Note>}
                <div className="grid shrink-0 gap-2 lg:grid-cols-2">
                    <BrowserTab blob={icon(1)} title={options.appName} name={t.tabLight} isDark={false} />
                    <BrowserTab blob={icon(1)} title={options.appName} name={t.tabDark} isDark />
                </div>
                <Sheet
                    tag="index.html"
                    meta={`<head> · ${plural(locale, tagCount, t.tagCount)}`}
                    className="h-55 lg:h-auto lg:min-h-40 lg:flex-1"
                    actions={<SheetButton icon={Copy} label={t.copyHead} onClick={copyHead} />}
                >
                    <CodeEditor label="index.html" value={head} language="markup" />
                </Sheet>
            </div>
        </ToolFrame>
    );
}
