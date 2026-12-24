"use client";

import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { BlockSlider, Brackets, Field, HudButton, Label, Tag, type Tone } from "@/components/hud";
import { formatColor, getContrast, getShades, parseColor, toHex } from "@/lib/code/color";
import { openText, useToolSettings, useToolText } from "@/lib/code/store";
import { codeMessages, colorMessages } from "@/lib/i18n/code";
import { cn } from "@/lib/utils";
import { Copy, Palette, Pipette, SwatchBook } from "lucide-react";
import { useSyncExternalStore } from "react";
import { ResultRow } from "../_components/parts";
import { Sheet } from "../_components/Sheet";
import { ToolFrame } from "../_components/ToolFrame";

const DEFAULTS = { mode: "formats" as "formats" | "shades", variable: "brand" };
const FALLBACK = parseColor("#ff5b1f")!;
const WHITE = parseColor("#ffffff")!;
const BLACK = parseColor("#000000")!;

type EyeDropperClass = new () => { open: () => Promise<{ sRGBHex: string }> };
const getEyeDropper = () => (window as { EyeDropper?: EyeDropperClass }).EyeDropper;
const subscribeNever = () => () => {};

export function ColorTool() {
    const code = useText(codeMessages);
    const t = useText(colorMessages);
    const copy = useCopy();
    const [text, change] = useToolText("color");
    const [settings, setSettings] = useToolSettings("color", DEFAULTS);
    const { mode, variable } = settings;
    // Only Chromium browsers can pick from the screen.
    const canPick = useSyncExternalStore(subscribeNever, () => getEyeDropper() !== undefined, () => false);

    const parsed = text.trim() ? parseColor(text) : null;
    const isUnknown = text.trim() !== "" && !parsed;
    const color = parsed ?? FALLBACK;
    const opaque = { ...color, a: 1 };
    const formats = formatColor(color);
    const shades = getShades(opaque);
    const name = variable.trim().replace(/\s+/g, "-") || "brand";
    const css = shades.map(({ name: shade, hex }) => `  --${name}-${shade}: ${hex};`).join("\n");
    const isShades = mode === "shades";
    const checks = [
        { name: t.onWhite, color: WHITE, ratio: getContrast(opaque, WHITE) },
        { name: t.onBlack, color: BLACK, ratio: getContrast(opaque, BLACK) },
    ];
    const rate = (ratio: number): { tone: Tone; text: string } =>
        ratio >= 4.5 ? { tone: "ok", text: t.passes } : ratio >= 3 ? { tone: "acc", text: t.largeOnly } : { tone: "err", text: t.fails };
    const best = checks[0].ratio >= checks[1].ratio ? checks[0] : checks[1];

    return (
        <ToolFrame
            tool="color"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "formats", icon: Palette, label: t.formats, hint: t.formatsHint },
                { id: "shades", icon: SwatchBook, label: t.shades, hint: t.shadesHint },
            ]}
            onText={(value) => openText("color", { input: value.trim() })}
            recent={{ title: formats.hex.toUpperCase(), info: parsed ? formats.rgb : null }}
            sections={[
                {
                    id: "color",
                    title: t.color,
                    value: formats.hex.toUpperCase(),
                    accent: true,
                    body: (
                        <>
                            <div className="grid gap-2" style={{ gridTemplateColumns: canPick ? "1fr 1fr" : "1fr" }}>
                                <label className="label relative flex h-9 cursor-pointer items-center justify-center gap-2 border border-line-2 bg-card px-2 text-center font-semibold focus-within:outline focus-within:outline-acc hover:border-line-3">
                                    <i className="size-4 shrink-0 border border-line-3" style={{ backgroundColor: toHex(opaque) }} />
                                    <span className="truncate">{t.pick}</span>
                                    <input
                                        type="color"
                                        aria-label={t.pick}
                                        value={toHex(opaque)}
                                        onChange={(e) => change(toHex({ ...parseColor(e.target.value)!, a: color.a }))}
                                        className="absolute inset-0 size-full cursor-pointer opacity-0"
                                    />
                                </label>
                                {canPick && (
                                    <HudButton
                                        icon={Pipette}
                                        className="min-w-0 px-2 [&]:whitespace-normal"
                                        onClick={() => {
                                            // Closing it with Esc is fine.
                                            new (getEyeDropper()!)().open().then(({ sRGBHex }) => change(sRGBHex), () => undefined);
                                        }}
                                    >
                                        {t.fromScreen}
                                    </HudButton>
                                )}
                            </div>
                            <div>
                                <Label right={<span className="font-mono text-xs font-medium">{Math.round(color.a * 100)}%</span>}>{t.opacity}</Label>
                                <BlockSlider label={t.opacity} value={Math.round(color.a * 100)} onChange={(next) => change(toHex({ ...color, a: next / 100 }))} />
                            </div>
                        </>
                    ),
                },
                ...(isShades
                    ? [
                          {
                              id: "variable" as const,
                              title: t.variable,
                              value: `--${name}-500`,
                              accent: true,
                              body: <Field label={t.variable} value={variable} onChange={(e) => setSettings({ variable: e.target.value })} />,
                          },
                      ]
                    : []),
            ]}
            summary={{
                label: t.contrast,
                value: `${best.ratio.toFixed(1)} : 1`,
                hint: best.name,
                tag: rate(best.ratio),
                meter: { value: best.ratio / 21, tone: "ok" },
            }}
            buttons={
                <HudButton kind="primary" size="lg" icon={Copy} disabled={isUnknown} onClick={() => copy(isShades ? `:root {\n${css}\n}` : formats.hex)}>
                    {isShades ? t.copyCss : t.copyHex}
                </HudButton>
            }
            readout={{
                before: ["HEX", formats.hex.toUpperCase()],
                after: ["OKLCH", formats.oklch],
            }}
        >
            <div className="flex min-h-0 flex-1 flex-col gap-4">
                <div className={cn("relative flex h-14 shrink-0 items-center gap-3.5 rounded-md border bg-panel px-3 shadow-float", isUnknown ? "border-err/60" : "border-acc/55")}>
                    <Brackets size={8} offset={5} className={isUnknown ? "text-err" : undefined} />
                    <span className="checker size-8 shrink-0 border border-line-3">
                        <i className="block size-full" style={{ backgroundColor: formats.hex }} />
                    </span>
                    <input
                        aria-label={t.color}
                        aria-invalid={isUnknown}
                        value={text}
                        onChange={(e) => change(e.target.value)}
                        placeholder={t.inputHint}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoComplete="off"
                        className="min-w-0 flex-1 bg-transparent font-mono text-base outline-none placeholder:text-tx-3"
                    />
                    {isUnknown && <Tag tone="err">{t.unknown}</Tag>}
                </div>
                {isShades ? (
                    <Sheet tag={t.shades} focus className="shrink-0" meta={`--${name}-50 … 950`} bodyClassName="overflow-visible">
                        <ul className="lg:grid lg:grid-cols-11 lg:p-3">
                            {shades.map(({ name: shade, hex }) => (
                                <li key={shade}>
                                    <button
                                        type="button"
                                        title={`${code.copy}: ${hex}`}
                                        onClick={() => copy(hex)}
                                        className="flex h-11 w-full items-center justify-between px-3.5 font-mono text-xs transition-transform hover:scale-[1.02] lg:h-60 lg:flex-col lg:justify-end lg:gap-1 lg:px-0 lg:pb-3 lg:text-[0.625rem]"
                                        style={{ backgroundColor: hex, color: getContrast(parseColor(hex)!, WHITE) >= 4.5 ? "#fff" : "#000" }}
                                    >
                                        <span className="font-semibold">{shade}</span>
                                        <span>{hex}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </Sheet>
                ) : (
                    <Sheet tag={t.formats} focus className="shrink-0" bodyClassName="overflow-visible">
                        <ul>
                            {Object.entries(formats).map(([key, value]) => (
                                <ResultRow key={key} name={key} value={value} copyLabel={code.copy} onCopy={() => copy(value)} />
                            ))}
                        </ul>
                    </Sheet>
                )}
                <Sheet tag={t.contrast} meta={t.contrastWith} className="shrink-0">
                    <div className="grid lg:grid-cols-2">
                        {checks.map(({ name: label, color: ink, ratio }) => {
                            const rating = rate(ratio);
                            return (
                                <div key={label} className="flex items-center gap-4 p-4" style={{ backgroundColor: toHex(opaque), color: toHex(ink) }}>
                                    <span className="text-2xl font-semibold">Aa</span>
                                    <span className="min-w-0 flex-1 text-[0.8125rem]">
                                        {label}
                                        <span className="block font-mono text-xs">{ratio.toFixed(2)} : 1</span>
                                    </span>
                                    <span className="bg-panel">
                                        <Tag tone={rating.tone}>{rating.text}</Tag>
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                    <p className="px-3.5 py-2.5 text-xs text-tx-3">{t.contrastNote}</p>
                </Sheet>
            </div>
        </ToolFrame>
    );
}
