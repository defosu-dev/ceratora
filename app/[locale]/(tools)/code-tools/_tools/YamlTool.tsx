"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { HudButton, Note } from "@/components/hud";
import { fixJson, parseJson, printJson } from "@/lib/code/json";
import { openText, useToolSettings, useToolText } from "@/lib/code/store";
import { applyEdits } from "@/lib/code/text";
import { jsonToYaml, yamlToJson } from "@/lib/code/yaml";
import { codeMessages, jsonMessages, yamlMessages } from "@/lib/i18n/code";
import { ArrowLeftRight, Braces, FileCode2 } from "lucide-react";
import { useMemo } from "react";
import { useAsync } from "../_hooks/useAsync";
import { getIndent, type Indent, IndentChoice, locate, useIndentName } from "../_components/parts";
import { TextTool, type TextProblem, useExportSection } from "../_components/TextTool";

const DEFAULTS = {
    mode: "json" as "json" | "yaml",
    indent: "2" as Indent,
    fileName: "data",
};

export function YamlTool() {
    const code = useText(codeMessages);
    const t = useText(yamlMessages);
    const json = useText(jsonMessages);
    const [text, setText] = useToolText("yaml");
    const [settings, setSettings] = useToolSettings("yaml", DEFAULTS);
    const { mode, fileName } = settings;
    const toJson = mode === "json";
    // YAML doesn't allow tabs.
    const indent = !toJson && settings.indent === "tab" ? "2" : settings.indent;
    const indentName = useIndentName(indent);
    const extension = toJson ? ".json" : ".yaml";
    const exportSection = useExportSection(extension, fileName, (name) => setSettings({ fileName: name }));

    const parsed = useMemo(
        () => (!toJson && text.trim() ? parseJson(text) : null),
        [toJson, text],
    );
    const isReady = text.trim() !== "" && (toJson || (parsed !== null && parsed.problems.length === 0));
    const result = useAsync(
        JSON.stringify([text, mode, indent]),
        isReady
            ? async () => {
                  if (toJson) return yamlToJson(text, getIndent(indent));
                  const source = printJson(parsed!.node!, { indent: "", sortKeys: false, shortArrays: false });
                  return { text: await jsonToYaml(source, Number(indent)), problems: [] };
              }
            : null,
    );

    const problems = useMemo<TextProblem[]>(() => {
        if (parsed) {
            return parsed.problems.map(({ code: name, start, end, fix }) => ({
                ...locate(text, start, json[name]),
                start,
                end,
                onFix: fix && (() => setText(applyEdits(text, [fix]))),
            }));
        }
        if (result.error) return [{ line: 1, column: 1, start: 0, end: 0, text: String(result.error) }];
        if (result.pending) return [];
        return (result.value?.problems ?? []).map(({ line, column, offset, message }) => ({
            line,
            column,
            start: offset,
            end: offset + 1,
            text: message,
        }));
    }, [parsed, text, json, setText, result.error, result.pending, result.value]);

    return (
        <TextTool
            tool="yaml"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "json", icon: Braces, label: t.toJson, hint: t.fromYaml },
                { id: "yaml", icon: FileCode2, label: t.toYaml, hint: t.fromJson },
            ]}
            inputLanguage={toJson ? "yaml" : "json"}
            outputLanguage={toJson ? "json" : "yaml"}
            accept=".yaml,.yml,.json,.txt"
            output={result.value?.text ?? ""}
            pending={result.pending}
            title={toJson ? "JSON" : "YAML"}
            problems={problems}
            fixable={problems.filter((problem) => problem.onFix).length}
            onFixAll={toJson ? undefined : () => setText(fixJson(text))}
            chip={toJson ? "json" : "yaml"}
            downloadName={`${fileName || "data"}${extension}`}
            sections={[
                {
                    id: "indent",
                    title: code.indent,
                    value: indentName,
                    accent: true,
                    body: (
                        <>
                            <IndentChoice value={indent} withTab={toJson} onChange={(next) => setSettings({ indent: next })} />
                            <HudButton
                                kind="dashed"
                                icon={ArrowLeftRight}
                                className="w-full"
                                disabled={!result.value?.text || problems.length > 0}
                                onClick={() => {
                                    openText("yaml", { input: result.value!.text });
                                    setSettings({ mode: toJson ? "yaml" : "json" });
                                }}
                            >
                                {t.swap}
                            </HudButton>
                            {toJson && <Note>{t.note}</Note>}
                        </>
                    ),
                },
                exportSection,
            ]}
        />
    );
}
