"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { Brackets, HudButton, Label, Tag } from "@/components/hud";
import { openText, useToolSettings, useToolText } from "@/lib/code/store";
import { formatDate, formatIso, formatRelative, getOffsetName, parseTime } from "@/lib/code/time";
import { format } from "@/lib/i18n";
import { codeMessages, timeMessages } from "@/lib/i18n/code";
import { cn } from "@/lib/utils";
import { ArrowLeftRight, Clock, Copy } from "lucide-react";
import { useMemo } from "react";
import { ResultRow } from "../_components/parts";
import { useNow } from "../_components/RecentTray";
import { Sheet } from "../_components/Sheet";
import { ToolFrame } from "../_components/ToolFrame";

const DEFAULTS = { mode: "convert" as "convert" | "live", zone: "UTC" };

export function TimeTool() {
    const { locale } = useAppProvider();
    const code = useText(codeMessages);
    const t = useText(timeMessages);
    const copy = useCopy();
    const now = useNow(1000);
    const [text, change] = useToolText("timestamp");
    const [settings, setSettings] = useToolSettings("timestamp", DEFAULTS);
    const { mode, zone } = settings;
    const isLive = mode === "live";

    const zones = useMemo(() => ["UTC", ...Intl.supportedValuesOf("timeZone").filter((name) => name !== "UTC")], []);
    const parsed = useMemo(() => (text.trim() ? parseTime(text) : null), [text]);
    const isUnknown = !isLive && text.trim() !== "" && !parsed;
    const time = isLive ? now : (parsed?.time ?? null);
    const here = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone, []);
    const seconds = time === null ? "" : String(Math.floor(time / 1000));

    const rows: [string, string][] =
        time === null
            ? []
            : [
                  [t.seconds, seconds],
                  [t.milliseconds, String(Math.round(time))],
                  ["ISO 8601, UTC", new Date(time).toISOString()],
                  [`${t.local} · ${getOffsetName(time)}`, formatDate(time, locale)],
                  [`ISO · ${getOffsetName(time)}`, formatIso(time, here)],
                  [zone === "UTC" ? "UTC" : `${zone} · ${getOffsetName(time, zone)}`, formatDate(time, locale, zone)],
                  [t.weekday, new Intl.DateTimeFormat(locale, { weekday: "long" }).format(time)],
                  [t.relative, formatRelative(time, now, locale)],
              ];

    return (
        <ToolFrame
            tool="timestamp"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "convert", icon: ArrowLeftRight, label: t.convert, hint: t.convertHint },
                { id: "live", icon: Clock, label: t.live, hint: t.liveHint },
            ]}
            onText={(value) => {
                setSettings({ mode: "convert" });
                openText("timestamp", { input: value.trim() });
            }}
            recent={{ title: text.trim().slice(0, 20), info: !isLive && parsed ? formatDate(parsed.time, locale) : null }}
            sections={[
                {
                    id: "zone",
                    title: t.zone,
                    value: zone,
                    accent: true,
                    body: (
                        <div>
                            <Label>{t.inZone}</Label>
                            <select
                                aria-label={t.zone}
                                value={zone}
                                onChange={(e) => setSettings({ zone: e.target.value })}
                                className="h-9 w-full border border-line-2 bg-panel px-2 font-mono text-xs outline-none focus:border-acc"
                            >
                                {zones.map((name) => (
                                    <option key={name}>{name}</option>
                                ))}
                            </select>
                        </div>
                    ),
                },
            ]}
            summary={{
                label: t.moment,
                value: time === null ? "–" : isLive ? new Intl.DateTimeFormat(locale, { timeStyle: "medium" }).format(time) : formatRelative(time, now, locale),
                hint: time === null ? (isUnknown ? t.unknown : t.convertHint) : formatDate(time, locale),
                ...(isUnknown && { tone: "err" as const }),
            }}
            buttons={
                <>
                    <HudButton kind="dashed" size="lg" icon={Copy} disabled={time === null} onClick={() => copy(new Date(time!).toISOString())}>
                        {t.copyIso}
                    </HudButton>
                    <HudButton kind="primary" size="lg" icon={Copy} disabled={time === null} onClick={() => copy(seconds)}>
                        {t.copyUnix}
                    </HudButton>
                </>
            }
            readout={{
                before: ["Unix", seconds || "–"],
                after: [t.local, time === null ? "–" : formatDate(time, locale)],
                ...(!isLive && parsed && { hint: { text: format(t.unitFound, { unit: parsed.unit ?? t.unitDate }) } }),
            }}
        >
            <div className="flex min-h-0 flex-1 flex-col gap-4">
                {!isLive && (
                    <div className={cn("relative flex min-h-14 shrink-0 flex-wrap items-center gap-x-3.5 gap-y-2 rounded-md border bg-panel px-3.5 py-2 shadow-float", isUnknown ? "border-err/60" : "border-acc/55")}>
                        <Brackets size={8} offset={5} className={isUnknown ? "text-err" : undefined} />
                        <input
                            aria-label={t.input}
                            aria-invalid={isUnknown}
                            value={text}
                            onChange={(e) => change(e.target.value)}
                            placeholder={t.placeholder}
                            spellCheck={false}
                            autoComplete="off"
                            className="min-w-50 flex-1 bg-transparent font-mono text-base outline-none placeholder:text-tx-3"
                        />
                        {isUnknown && <Tag tone="err">{t.unknown}</Tag>}
                        <HudButton size="sm" icon={Clock} onClick={() => change(String(Math.floor(Date.now() / 1000)))}>
                            {t.useNow}
                        </HudButton>
                    </div>
                )}
                <Sheet tag={t.results} focus={time !== null} className="shrink-0" bodyClassName="overflow-visible">
                    {rows.length > 0 ? (
                        <ul>
                            {rows.map(([name, value]) => (
                                <ResultRow key={name} name={<span className="normal-case">{name}</span>} value={value} copyLabel={code.copy} onCopy={() => copy(value)} />
                            ))}
                        </ul>
                    ) : (
                        <p className="px-6 py-14 text-center text-[0.8125rem] text-tx-3">{t.input}</p>
                    )}
                </Sheet>
            </div>
        </ToolFrame>
    );
}
