"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { Choice, HudButton, Label } from "@/components/hud";
import { CASE_NAMES, type CaseName, changeCase, getSlug, splitWords } from "@/lib/code/case";
import { openText, setText, useToolSettings, useToolText } from "@/lib/code/store";
import { plural } from "@/lib/i18n";
import { caseMessages, codeMessages } from "@/lib/i18n/code";
import { CaseSensitive, Copy, Link2 } from "lucide-react";
import { CodeEditor } from "../_components/CodeEditor";
import { InputActions, Placeholder, ResultRow } from "../_components/parts";
import { Sheet } from "../_components/Sheet";
import { Switch } from "../_components/Switch";
import { ToolFrame } from "../_components/ToolFrame";

const DEFAULTS = {
    mode: "case" as "case" | "slug",
    picked: "camelCase" as CaseName,
    separator: "-" as "-" | "_",
    maxLength: 0,
    transliterate: true,
};
const LENGTHS = [0, 40, 60, 80];

export function CaseTool() {
    const { locale } = useAppProvider();
    const code = useText(codeMessages);
    const t = useText(caseMessages);
    const copy = useCopy();
    const [text, change] = useToolText("case");
    const [settings, setSettings] = useToolSettings("case", DEFAULTS);
    const { mode, picked, separator, maxLength, transliterate } = settings;
    const isSlug = mode === "slug";
    const hasText = text.trim() !== "";
    const slug = text
        .split("\n")
        .map((line) => getSlug(line, { separator, maxLength, transliterate }))
        .join("\n");
    const output = isSlug ? slug : changeCase(text, picked);
    const words = plural(locale, splitWords(text).length, t.wordCount);
    const chars = plural(locale, [...text].length, t.charCount);
    const receive = (value: string) => openText("case", { input: value });

    return (
        <ToolFrame
            tool="case"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "case", icon: CaseSensitive, label: t.cases, hint: t.casesHint },
                { id: "slug", icon: Link2, label: t.slug, hint: t.slugHint },
            ]}
            onText={receive}
            recent={{ title: isSlug ? "slug" : picked, info: hasText ? words : null }}
            sections={
                isSlug
                    ? [
                          {
                              id: "slug",
                              title: code.options,
                              body: (
                                  <>
                                      <Switch label={t.transliterate} hint={t.transliterateHint} checked={transliterate} onChange={(next) => setSettings({ transliterate: next })} />
                                      <div>
                                          <Label>{t.separator}</Label>
                                          <Choice
                                              label={t.separator}
                                              columns={2}
                                              value={separator}
                                              onChange={(next) => setSettings({ separator: next })}
                                              options={[
                                                  { value: "-", label: "a-b" },
                                                  { value: "_", label: "a_b" },
                                              ]}
                                          />
                                      </div>
                                      <div>
                                          <Label>{t.maxLength}</Label>
                                          <Choice
                                              label={t.maxLength}
                                              columns={4}
                                              value={String(maxLength)}
                                              onChange={(next) => setSettings({ maxLength: Number(next) })}
                                              options={LENGTHS.map((length) => ({ value: String(length), label: length || t.noLimit }))}
                                              className="[&_button]:text-xs"
                                          />
                                      </div>
                                  </>
                              ),
                          },
                      ]
                    : []
            }
            summary={{
                label: isSlug ? "slug" : picked,
                value: hasText ? output.split("\n")[0] || "–" : "–",
                hint: hasText ? `${words} · ${chars}` : code.waiting,
            }}
            buttons={
                <HudButton kind="primary" size="lg" icon={Copy} disabled={!hasText} onClick={() => copy(output)}>
                    {code.copyOutput}
                </HudButton>
            }
            readout={{
                before: [code.input, hasText ? `${words} · ${chars}` : "–"],
                hint: { text: t.lineHint },
            }}
        >
            <div className="flex min-h-0 flex-1 flex-col gap-4">
                <Sheet
                    tag={code.input}
                    meta={hasText ? words : code.empty}
                    className="h-40 shrink-0"
                    actions={<InputActions onText={receive} onClear={text ? () => setText("case", "") : undefined} />}
                >
                    <CodeEditor label={code.input} value={text} onChange={change} numbers={false} placeholder={t.placeholder} />
                </Sheet>
                <Sheet tag={isSlug ? "slug" : t.results} focus={hasText} className="min-h-40 lg:flex-1" bodyClassName="overflow-y-auto">
                    {!hasText ? (
                        <Placeholder title={code.waiting} />
                    ) : isSlug ? (
                        <ul>
                            {slug.split("\n").map((line, i) => (
                                <ResultRow key={i} name={String(i + 1).padStart(2, "0")} value={line} copyLabel={code.copy} onCopy={() => copy(line)} />
                            ))}
                        </ul>
                    ) : (
                        <ul>
                            {CASE_NAMES.map((name) => {
                                const value = changeCase(text, name);
                                return (
                                    <ResultRow
                                        key={name}
                                        name={<span className="normal-case">{name}</span>}
                                        value={value}
                                        active={name === picked}
                                        copyLabel={code.copy}
                                        onCopy={() => {
                                            setSettings({ picked: name });
                                            void copy(value);
                                        }}
                                    />
                                );
                            })}
                        </ul>
                    )}
                </Sheet>
            </div>
        </ToolFrame>
    );
}
