"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { Brackets, Field, HudButton, Label, Note } from "@/components/hud";
import type { Mark } from "@/lib/code/highlight";
import { type ExplainKind, explainPattern, FLAGS, runRegex, splitPattern } from "@/lib/code/regex";
import { setText, useToolSettings, useToolText } from "@/lib/code/store";
import { countLines } from "@/lib/code/text";
import { format, plural } from "@/lib/i18n";
import { codeMessages, regexToolMessages } from "@/lib/i18n/code";
import { regexMessages } from "@/lib/i18n/regex";
import { cn } from "@/lib/utils";
import { Copy, Replace, Search } from "lucide-react";
import { useMemo } from "react";
import { useAsync } from "../_hooks/useAsync";
import { CodeEditor, MARKS } from "../_components/CodeEditor";
import { InputActions, Placeholder } from "../_components/parts";
import { Sheet, SheetButton } from "../_components/Sheet";
import { Switch } from "../_components/Switch";
import { ToolFrame } from "../_components/ToolFrame";

const DEFAULTS = { mode: "match" as "match" | "replace", flags: "gi" };
const MATCHES_SHOWN = 200;
const GROUP_COLORS = ["text-sy-num", "text-sy-kw", "text-sy-str", "text-ok"];
const GROUP_MARKS = [
    "border-b-2 border-sy-num",
    "border-b-2 border-sy-kw",
    "border-b-2 border-sy-str",
    "border-b-2 border-ok",
];
const EXPLAIN_COLORS: Record<ExplainKind, string> = {
    group: "text-sy-num",
    set: "text-sy-str",
    text: "text-tx",
    anchor: "text-sy-kw",
    other: "text-tx-3",
};

export function RegexTool() {
    const { locale } = useAppProvider();
    const code = useText(codeMessages);
    const t = useText(regexToolMessages);
    const explainTexts = useText(regexMessages);
    const copy = useCopy();
    const [pattern, setPattern] = useToolText("regex", "pattern");
    const [text, changeText] = useToolText("regex", "text");
    const [replacement, setReplacement] = useToolText("regex", "replacement");
    const [settings, setSettings] = useToolSettings("regex", DEFAULTS);
    const { mode, flags } = settings;
    const isReplace = mode === "replace";

    /** A pattern written as /a/g brings its own flags. */
    const changePattern = (value: string) => {
        const split = splitPattern(value);
        setPattern(split?.pattern ?? value);
        if (split) setSettings({ flags: split.flags });
    };

    const mistake = useMemo(() => {
        try {
            new RegExp(pattern, flags);
            return null;
        } catch (error) {
            // "Invalid regular expression: /(/: Unterminated group"
            return String(error).replace(/^.*\/\w*: /, "");
        }
    }, [pattern, flags]);
    const canRun = pattern !== "" && mistake === null;
    const run = useAsync(
        JSON.stringify([pattern, flags, text, isReplace && replacement]),
        canRun ? (signal) => runRegex({ pattern, flags, text, replacement: isReplace ? replacement : null }, signal) : null,
        150,
    );
    const explained = useAsync(
        JSON.stringify([pattern, flags, locale]),
        canRun ? () => explainPattern(pattern, flags, explainTexts, locale) : null,
    );

    const done = run.value?.status === "done" ? run.value : null;
    const isSlow = run.value?.status === "slow";
    const matches = useMemo(() => done?.matches ?? [], [done]);
    const groupNames = matches[0]?.groups.map((group) => group.name) ?? [];
    const marks = useMemo<Mark[]>(
        () =>
            // Positions belong to the text the run has seen.
            run.pending
                ? []
                : matches.flatMap((match) => [
                      { start: match.start, end: match.end, className: MARKS.match },
                      ...match.groups
                          .map((group, i) => ({ start: group.start, end: group.end, className: GROUP_MARKS[i % GROUP_MARKS.length] }))
                          .filter((mark) => mark.start >= 0 && mark.end > mark.start),
                  ]),
        [matches, run.pending],
    );
    const matchText = plural(locale, matches.length, t.matchCount) + (done?.more ? "+" : "");
    const groupText = groupNames.length > 0 ? groupNames.join(" · ") : t.noGroups;
    const ms = done && (done.ms < 0.1 ? "0.1" : done.ms.toFixed(1));

    const patterns: [string, string, string][] = [
        [t.email, String.raw`(?<user>[\w.+-]+)@(?<domain>[\w-]+(?:\.[a-z]{2,})+)`, "gi"],
        [t.address, String.raw`https?:\/\/(?<host>[^\s\/?#]+)(?<path>[^\s?#]*)`, "gi"],
        [t.date, String.raw`(?<day>\d{2})\.(?<month>\d{2})\.(?<year>\d{4})`, "g"],
        [t.phone, String.raw`\+380[\s(-]*\d{2}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}`, "g"],
        [t.hexColor, String.raw`#(?:[\da-f]{3}){1,2}\b`, "gi"],
        [t.ip, String.raw`\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?!$)|\b)){4}\b`, "g"],
    ];
    const flagNames: Record<(typeof FLAGS)[number], string> = {
        g: t.flagG,
        i: t.flagI,
        m: t.flagM,
        s: t.flagS,
        u: t.flagU,
        y: t.flagY,
    };
    const toggleFlag = (flag: string) =>
        setSettings({ flags: flags.includes(flag) ? flags.replace(flag, "") : flags + flag });

    return (
        <ToolFrame
            tool="regex"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "match", icon: Search, label: t.match, hint: t.matchHint },
                { id: "replace", icon: Replace, label: t.replace, hint: t.replaceHint },
            ]}
            onText={(value) => {
                const split = splitPattern(value);
                if (split) changePattern(value);
                else setText("regex", value, "text");
            }}
            recent={{
                title: pattern.length > 14 ? `${pattern.slice(0, 14)}…` : pattern,
                info: done && !run.pending ? matchText : null,
            }}
            sections={[
                ...(isReplace
                    ? [
                          {
                              id: "replace" as const,
                              title: t.replace,
                              value: replacement || "–",
                              accent: true,
                              body: (
                                  <div>
                                      <Label>{t.replaceWith}</Label>
                                      <Field label={t.replaceWith} placeholder="$1" value={replacement} onChange={(e) => setReplacement(e.target.value)} />
                                      <p className="mt-2 text-xs text-tx-3">{t.replaceNote}</p>
                                  </div>
                              ),
                          },
                      ]
                    : []),
                {
                    id: "common",
                    title: t.common,
                    value: `${t.email} · ${t.date}…`,
                    accent: true,
                    body: (
                        <div className="grid grid-cols-2 gap-1.5">
                            {patterns.map(([name, source, itsFlags]) => (
                                <button
                                    key={name}
                                    type="button"
                                    onClick={() => {
                                        setPattern(source);
                                        setSettings({ flags: itsFlags });
                                    }}
                                    className={cn(
                                        "h-8 truncate rounded-sm border px-2.5 text-left text-xs transition-colors",
                                        source === pattern ? "border-acc bg-raise" : "border-line-2 text-tx-2 hover:border-line-3 hover:text-tx",
                                    )}
                                >
                                    {name}
                                </button>
                            ))}
                        </div>
                    ),
                },
                {
                    id: "flags",
                    title: t.flags,
                    value: flags || "–",
                    accent: true,
                    body: (
                        <>
                            {FLAGS.map((flag) => (
                                <Switch key={flag} label={flag} hint={flagNames[flag]} checked={flags.includes(flag)} onChange={() => toggleFlag(flag)} />
                            ))}
                            <p className="text-xs text-tx-3">{t.engine}</p>
                        </>
                    ),
                },
            ]}
            summary={{
                label: t.found,
                value: mistake ? "?" : isSlow ? t.slowShort : done ? matchText : "–",
                ...((mistake || isSlow) && { tone: "err" as const }),
                hint: done ? `${plural(locale, groupNames.length, t.groupCount)} · ${format(t.inMs, { ms: ms! })}` : (mistake ?? ""),
                meter: { value: matches.length > 0 ? 1 : 0, tone: "acc" },
            }}
            buttons={
                <>
                    {isReplace && (
                        <HudButton kind="dashed" size="lg" icon={Copy} disabled={!done?.replaced} onClick={() => copy(done!.replaced!)}>
                            {t.copyResult}
                        </HudButton>
                    )}
                    <HudButton kind="primary" size="lg" icon={Copy} disabled={!pattern} onClick={() => copy(`/${pattern}/${flags}`)}>
                        {t.copyPattern}
                    </HudButton>
                </>
            }
            readout={{
                before: [t.matches, done ? matchText : "–"],
                after: [t.groups, groupText],
                ...(ms && { tag: { tone: "mute" as const, text: format(t.inMs, { ms }) } }),
            }}
        >
            <div className="flex min-h-0 flex-1 flex-col gap-4">
                <div className={cn("relative flex min-h-13 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-md border bg-panel px-3.5 py-2 shadow-float", mistake ? "border-err/60" : "border-acc/55")}>
                    <Brackets size={8} offset={5} className={mistake ? "text-err" : undefined} />
                    <label htmlFor="regex-pattern" className={cn("label text-[0.625rem] font-semibold", mistake ? "text-err" : "text-acc-tx")}>
                        {t.pattern}
                    </label>
                    <div className="flex min-w-55 flex-1 items-center font-mono text-[0.9375rem]">
                        <span className="text-tx-3">/</span>
                        <input
                            id="regex-pattern"
                            value={pattern}
                            onChange={(e) => changePattern(e.target.value)}
                            spellCheck={false}
                            autoCapitalize="off"
                            autoComplete="off"
                            placeholder={String.raw`(\w+)@(\w+)`}
                            className="min-w-0 flex-1 bg-transparent px-1 text-sy-str outline-none placeholder:text-tx-3"
                        />
                        <span className="text-tx-3">/{flags}</span>
                    </div>
                    <div className="flex gap-1">
                        {FLAGS.slice(0, 5).map((flag) => {
                            const on = flags.includes(flag);
                            return (
                                <button
                                    key={flag}
                                    type="button"
                                    title={flagNames[flag]}
                                    aria-label={`${flag}: ${flagNames[flag]}`}
                                    aria-pressed={on}
                                    onClick={() => toggleFlag(flag)}
                                    className={cn(
                                        "size-6.5 rounded-xs border font-mono text-xs",
                                        on ? "border-act bg-act text-on-act" : "border-line-2 text-tx-3 hover:text-tx",
                                    )}
                                >
                                    {flag}
                                </button>
                            );
                        })}
                    </div>
                </div>
                {mistake && <Note tone="err">{t.broken}: {mistake}</Note>}
                {isSlow && <Note tone="err">{t.slow}</Note>}
                <Sheet
                    tag={t.testText}
                    meta={text ? `${plural(locale, countLines(text), code.lineCount)}${done ? ` · ${matchText}` : ""}` : code.empty}
                    className="h-50 shrink-0"
                    actions={
                        <InputActions
                            onText={(value) => setText("regex", value, "text")}
                            onClear={text ? () => setText("regex", "", "text") : undefined}
                        />
                    }
                >
                    <CodeEditor label={t.testText} value={text} onChange={changeText} marks={marks} numbers={false} placeholder={code.pasteHint} />
                </Sheet>
                <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
                    {isReplace ? (
                        <Sheet
                            tag={t.result}
                            focus={Boolean(done?.replaced)}
                            className="h-60 lg:h-auto lg:min-h-40"
                            actions={<SheetButton icon={Copy} label={code.copy} disabled={!done?.replaced} onClick={() => copy(done!.replaced!)} />}
                        >
                            <CodeEditor label={t.result} value={done?.replaced ?? ""} numbers={false} />
                        </Sheet>
                    ) : (
                        <Sheet
                            tag={t.matches}
                            meta={matches.length > MATCHES_SHOWN ? format(t.onlyFirst, { n: MATCHES_SHOWN }) : undefined}
                            className="h-60 lg:h-auto lg:min-h-40"
                            bodyClassName="overflow-auto"
                        >
                            {matches.length === 0 ? (
                                <Placeholder title={canRun && text ? t.noMatches : code.empty} />
                            ) : (
                                <table className="w-full text-left font-mono text-xs">
                                    <thead className="label text-[0.5625rem] text-tx-3">
                                        <tr>
                                            <th className="px-3.5 py-2 font-normal">#</th>
                                            {groupNames.length > 0 ? (
                                                groupNames.map((name, i) => (
                                                    <th key={i} className={cn("px-2 font-normal", GROUP_COLORS[i % GROUP_COLORS.length])}>{name}</th>
                                                ))
                                            ) : (
                                                <th className="px-2 font-normal">{t.found}</th>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {matches.slice(0, MATCHES_SHOWN).map((match, i) => (
                                            <tr key={i} className="border-t border-line align-top">
                                                <td className="label px-3.5 py-2 text-[0.5625rem] text-acc-tx">{String(i + 1).padStart(2, "0")}</td>
                                                {match.groups.length > 0 ? (
                                                    match.groups.map((group, n) => (
                                                        <td key={n} className="px-2 py-2 break-all">{group.value ?? "–"}</td>
                                                    ))
                                                ) : (
                                                    <td className="px-2 py-2 break-all">{text.slice(match.start, match.end)}</td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </Sheet>
                    )}
                    <Sheet tag={t.explained} className="h-60 lg:h-auto lg:min-h-40" bodyClassName="overflow-auto">
                        {explained.value && canRun ? (
                            <dl className="py-1.5">
                                {explained.value.map((part, i) => (
                                    <div key={i} className="grid grid-cols-[minmax(6rem,2fr)_3fr] gap-3 px-3.5 py-1.5 text-xs">
                                        <dt className={cn("truncate font-mono font-medium", EXPLAIN_COLORS[part.kind])} style={{ paddingLeft: part.depth * 10 }} title={part.raw}>
                                            {part.raw}
                                        </dt>
                                        <dd className="text-tx-2">{part.text}</dd>
                                    </div>
                                ))}
                            </dl>
                        ) : (
                            <Placeholder title={t.explainedEmpty} />
                        )}
                    </Sheet>
                </div>
            </div>
        </ToolFrame>
    );
}
