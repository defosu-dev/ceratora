"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { fixJson, parseJson, printJson } from "@/lib/code/json";
import { useToolSettings, useToolText } from "@/lib/code/store";
import { applyEdits } from "@/lib/code/text";
import { format } from "@/lib/i18n";
import { codeMessages, jsonMessages } from "@/lib/i18n/code";
import { AlignLeft, Minimize2 } from "lucide-react";
import { useMemo } from "react";
import { toast } from "react-toastify";
import { getIndent, type Indent, IndentChoice, locate, useIndentName } from "../_components/parts";
import { Switch } from "../_components/Switch";
import { TextTool, useExportSection } from "../_components/TextTool";

const DEFAULTS = {
    mode: "format" as "format" | "minify",
    indent: "2" as Indent,
    sortKeys: false,
    shortArrays: true,
    fixOnPaste: true,
    fileName: "data",
};

export function JsonTool() {
    const code = useText(codeMessages);
    const t = useText(jsonMessages);
    const [text, setText] = useToolText("json");
    const [settings, setSettings] = useToolSettings("json", DEFAULTS);
    const { mode, indent, sortKeys, shortArrays, fixOnPaste, fileName } = settings;
    const indentName = useIndentName(indent);
    const exportSection = useExportSection(".json", fileName, (name) => setSettings({ fileName: name }));

    const parsed = useMemo(() => (text.trim() ? parseJson(text) : null), [text]);
    const output = useMemo(
        () =>
            parsed?.node && parsed.problems.length === 0
                ? printJson(parsed.node, {
                      indent: mode === "minify" ? "" : getIndent(indent),
                      sortKeys,
                      shortArrays,
                  })
                : "",
        [parsed, mode, indent, sortKeys, shortArrays],
    );
    const problems = useMemo(
        () =>
            (parsed?.problems ?? []).map(({ code: name, start, end, fix }) => ({
                ...locate(text, start, t[name]),
                start,
                end,
                onFix: fix && (() => setText(applyEdits(text, [fix]))),
            })),
        [parsed, text, setText, t],
    );

    const fixPasted = (value: string) => {
        const count = fixOnPaste && value.trim() ? parseJson(value).problems.length : 0;
        if (count === 0) return value;
        const fixed = fixJson(value);
        // A text that can't be fully fixed is better left as it was.
        if (parseJson(fixed).problems.length > 0) return value;
        toast.success(format(t.fixed, { n: count }), { toastId: "fixed" });
        return fixed;
    };

    return (
        <TextTool
            tool="json"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "format", icon: AlignLeft, label: code.format, hint: code.formatHint },
                { id: "minify", icon: Minimize2, label: code.minify, hint: code.oneLine },
            ]}
            inputLanguage="json"
            outputLanguage="json"
            accept=".json,.webmanifest,.map,.txt"
            fixPasted={fixPasted}
            output={output}
            title={mode === "minify" ? t.minified : t.formatted}
            problems={problems}
            fixable={problems.filter((problem) => problem.onFix).length}
            onFixAll={() => setText(fixJson(text))}
            chip={mode === "minify" ? "min" : indent === "tab" ? "tab" : `${indent} sp`}
            showChange={mode === "minify"}
            downloadName={`${fileName || "data"}.json`}
            canFormatInput
            sections={[
                {
                    id: "indent",
                    title: mode === "minify" ? code.options : code.indent,
                    value: mode === "minify" ? undefined : indentName,
                    accent: true,
                    body: (
                        <>
                            {mode === "format" && (
                                <IndentChoice value={indent} onChange={(next) => setSettings({ indent: next })} />
                            )}
                            <Switch label={t.sortKeys} hint={t.sortKeysHint} checked={sortKeys} onChange={(next) => setSettings({ sortKeys: next })} />
                            {mode === "format" && (
                                <Switch label={t.shortArrays} hint={t.shortArraysHint} checked={shortArrays} onChange={(next) => setSettings({ shortArrays: next })} />
                            )}
                        </>
                    ),
                },
                {
                    id: "clean",
                    title: t.cleanUp,
                    value: fixOnPaste ? t.fixOnPaste : undefined,
                    accent: true,
                    body: (
                        <Switch label={t.fixOnPaste} hint={t.fixOnPasteHint} checked={fixOnPaste} onChange={(next) => setSettings({ fixOnPaste: next })} />
                    ),
                },
                exportSection,
            ]}
        />
    );
}
