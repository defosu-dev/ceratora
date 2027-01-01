"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { Choice, Label } from "@/components/hud";
import { type CssBrowsers, formatCss, getRemovedLines, minifyCss } from "@/lib/code/css";
import { useFileName, useToolSettings, useToolText } from "@/lib/code/store";
import { getGzipSize, getOffset } from "@/lib/code/text";
import { downloadText, formatBytes } from "@/lib/files";
import { plural } from "@/lib/i18n";
import { codeMessages, cssMessages } from "@/lib/i18n/code";
import { AlignLeft, Minimize2 } from "lucide-react";
import { useMemo } from "react";
import { useAsync } from "../_hooks/useAsync";
import type { LineTone } from "../_components/CodeEditor";
import { getTabOptions, type Indent, IndentChoice, useIndentName } from "../_components/parts";
import { Switch } from "../_components/Switch";
import { TextTool, type TextProblem, useExportSection } from "../_components/TextTool";
import type { FrameSection } from "../_components/ToolFrame";

const DEFAULTS = {
    mode: "minify" as "format" | "minify",
    indent: "2" as Indent,
    browsers: "none" as CssBrowsers,
    keepLicense: true,
    sourceMap: false,
    fileName: "styles",
};

export function CssTool() {
    const { locale } = useAppProvider();
    const code = useText(codeMessages);
    const t = useText(cssMessages);
    const [text] = useToolText("css");
    const openedName = useFileName("css");
    const [settings, setSettings] = useToolSettings("css", DEFAULTS);
    const { mode, indent, browsers, keepLicense, sourceMap, fileName } = settings;
    const indentName = useIndentName(indent);
    const isMin = mode === "minify";
    const extension = isMin ? ".min.css" : ".css";
    const exportSection = useExportSection(extension, fileName, (name) => setSettings({ fileName: name }));
    const outputName = `${fileName || "styles"}${extension}`;

    const result = useAsync(
        JSON.stringify([text, mode, indent, browsers, keepLicense, sourceMap]),
        text.trim()
            ? async () => {
                  if (!isMin) {
                      return { css: await formatCss(text, getTabOptions(indent)), map: null, warnings: [], gzip: 0 };
                  }
                  const minified = await minifyCss(text, {
                      browsers,
                      keepLicense,
                      sourceMap,
                      fileName: openedName ?? "styles.css",
                  });
                  return { ...minified, gzip: await getGzipSize(minified.css) };
              }
            : null,
    );
    const output = result.value?.css ?? "";

    const problems = useMemo<TextProblem[]>(() => {
        if (!result.error) return [];
        const { reason, loc } = result.error as {
            reason?: string;
            loc?: { start?: { line: number; column: number } };
        };
        const start = loc?.start;
        if (!start) return [{ line: 1, column: 1, start: 0, end: 0, text: code.loadFailed }];
        const offset = getOffset(text, start);
        return [{ ...start, start: offset, end: offset + 1, text: reason ?? String(result.error) }];
    }, [result.error, text, code]);

    const removed = useMemo(() => (isMin ? getRemovedLines(text) : []), [isMin, text]);
    const lineTones = useMemo(
        () => new Map<number, LineTone>(removed.map((line) => [line, "err"])),
        [removed],
    );
    const comments = useMemo(() => text.match(/\/\*(?!!)[\s\S]*?\*\//g)?.length ?? 0, [text]);

    const browserNames: Record<CssBrowsers, string> = {
        none: t.browsersNone,
        recent: t.browsersRecent,
        wide: t.browsersWide,
    };
    const minifySections: FrameSection[] = [
        {
            id: "minify",
            title: code.minify,
            value: "min.css",
            accent: true,
            body: (
                <>
                    <p className="text-xs text-tx-3">{t.minifyNote}</p>
                    <Switch label={t.license} hint={t.licenseHint} checked={keepLicense} onChange={(next) => setSettings({ keepLicense: next })} />
                    <Switch label={t.sourceMap} hint={t.sourceMapHint} checked={sourceMap} onChange={(next) => setSettings({ sourceMap: next })} />
                </>
            ),
        },
        {
            id: "browsers",
            title: t.browsers,
            value: browserNames[browsers],
            accent: browsers !== "none",
            body: (
                <div>
                    <Label>{t.browsers}</Label>
                    <Choice<CssBrowsers>
                        label={t.browsers}
                        value={browsers}
                        onChange={(next) => setSettings({ browsers: next })}
                        options={(Object.keys(browserNames) as CssBrowsers[]).map((value) => ({ value, label: browserNames[value] }))}
                        className="[&_button]:text-xs"
                    />
                    <p className="mt-2 text-xs text-tx-3">{browsers === "none" ? t.browsersNoneHint : t.browsersHint}</p>
                </div>
            ),
        },
    ];

    return (
        <TextTool
            tool="css"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "format", icon: AlignLeft, label: code.format, hint: code.formatHint },
                { id: "minify", icon: Minimize2, label: code.minify, hint: "min.css" },
            ]}
            inputLanguage="css"
            outputLanguage="css"
            accept=".css,.txt"
            output={output}
            pending={result.pending}
            title={outputName}
            problems={problems}
            warnings={(result.value?.warnings ?? []).map((warning) => ({ ...warning, text: t.skipped }))}
            chip={isMin ? "min" : indent === "tab" ? "tab" : `${indent} sp`}
            lineTones={lineTones}
            legend={
                removed.length > 0 && (
                    <span className="flex items-center gap-1.5">
                        <i className="size-2.5 rounded-xs bg-err/50" />
                        {t.removed}: {plural(locale, comments, t.commentCount)}
                    </span>
                )
            }
            downloadName={outputName}
            onDownload={() => {
                const map = result.value?.map;
                const link = map ? `\n/*# sourceMappingURL=${outputName}.map */` : "";
                downloadText(output + link, outputName, "text/css");
                if (map) downloadText(map, `${outputName}.map`, "application/json");
            }}
            downloadLabel={isMin ? ".min.css" : ".css"}
            primary="download"
            showChange={isMin}
            readoutHint={isMin ? (result.value?.gzip ? { text: `gzip ≈ ${formatBytes(result.value.gzip, locale)}`, key: "gz" } : undefined) : { text: code.formatsInput, key: "Ctrl ⇧ F" }}
            canFormatInput={!isMin}
            sections={[
                ...(isMin
                    ? minifySections
                    : [
                          {
                              id: "indent" as const,
                              title: code.indent,
                              value: indentName,
                              accent: true,
                              body: <IndentChoice value={indent} onChange={(next) => setSettings({ indent: next })} />,
                          },
                      ]),
                exportSection,
            ]}
        />
    );
}
