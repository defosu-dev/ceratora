"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { Choice, Label } from "@/components/hud";
import { formatSql, minifySql, SQL_DIALECTS } from "@/lib/code/sql";
import { useToolSettings, useToolText } from "@/lib/code/store";
import { getOffset } from "@/lib/code/text";
import { codeMessages, sqlMessages } from "@/lib/i18n/code";
import { AlignLeft, Minimize2 } from "lucide-react";
import type { SqlLanguage } from "sql-formatter";
import { useMemo } from "react";
import { useAsync } from "../_hooks/useAsync";
import { getTabOptions, type Indent, IndentChoice } from "../_components/parts";
import { TextTool, type TextProblem, useExportSection } from "../_components/TextTool";
import type { FrameSection } from "../_components/ToolFrame";

const DEFAULTS = {
    mode: "format" as "format" | "minify",
    dialect: "sql" as SqlLanguage,
    keywords: "upper" as "upper" | "lower" | "preserve",
    indent: "2" as Indent,
    fileName: "query",
};

export function SqlTool() {
    const code = useText(codeMessages);
    const t = useText(sqlMessages);
    const [text] = useToolText("sql");
    const [settings, setSettings] = useToolSettings("sql", DEFAULTS);
    const { mode, dialect, keywords, indent, fileName } = settings;
    const isMin = mode === "minify";
    const exportSection = useExportSection(".sql", fileName, (name) => setSettings({ fileName: name }));

    const result = useAsync(
        JSON.stringify([text, mode, dialect, keywords, indent]),
        text.trim()
            ? async () => (isMin ? minifySql(text) : formatSql(text, { dialect, keywords, ...getTabOptions(indent) }))
            : null,
    );
    const problems = useMemo<TextProblem[]>(() => {
        if (!result.error) return [];
        const position = /line (\d+) column (\d+)/.exec(String(result.error));
        const line = Number(position?.[1] ?? 1);
        const column = Number(position?.[2] ?? 1);
        const start = getOffset(text, { line, column });
        return [{ line, column, start, end: start + 1, text: position ? t.failed : code.loadFailed }];
    }, [result.error, text, t, code]);

    const formatSections: FrameSection[] = [
        {
            id: "dialect",
            title: t.dialect,
            value: SQL_DIALECTS.find(({ id }) => id === dialect)?.name,
            accent: true,
            body: (
                <>
                    <Choice
                        label={t.dialect}
                        value={dialect}
                        onChange={(next) => setSettings({ dialect: next })}
                        options={SQL_DIALECTS.map(({ id, name }) => ({ value: id, label: name }))}
                        className="[&_button]:text-xs"
                    />
                    <div>
                        <Label>{t.keywords}</Label>
                        <Choice
                            label={t.keywords}
                            value={keywords}
                            onChange={(next) => setSettings({ keywords: next })}
                            options={[
                                { value: "upper", label: "SELECT" },
                                { value: "lower", label: "select" },
                                { value: "preserve", label: t.asIs },
                            ]}
                            className="[&_button]:text-xs"
                        />
                    </div>
                    <IndentChoice value={indent} onChange={(next) => setSettings({ indent: next })} />
                </>
            ),
        },
    ];

    return (
        <TextTool
            tool="sql"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "format", icon: AlignLeft, label: code.format, hint: code.formatHint },
                { id: "minify", icon: Minimize2, label: code.minify, hint: code.oneLine },
            ]}
            inputLanguage="sql"
            outputLanguage="sql"
            accept=".sql,.txt"
            output={result.value ?? ""}
            pending={result.pending}
            title={isMin ? code.minify.toLowerCase() : code.format.toLowerCase()}
            problems={problems}
            chip={isMin ? "min" : "sql"}
            showChange={isMin}
            downloadName={`${fileName || "query"}.sql`}
            canFormatInput
            sections={[...(isMin ? [] : formatSections), exportSection]}
        />
    );
}
