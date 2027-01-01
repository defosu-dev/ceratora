"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { HudButton } from "@/components/hud";
import {
    base64ToBytes,
    bytesToBase64,
    bytesToText,
    detectFileType,
    splitDataUri,
    wrapLines,
} from "@/lib/code/encode";
import { getAlt } from "@/lib/site";
import { openText, useToolSettings, useToolText } from "@/lib/code/store";
import { downloadBlob, formatBytes } from "@/lib/files";
import { codeMessages, encodeMessages } from "@/lib/i18n/code";
import { Binary, Download, FileIcon, Type } from "lucide-react";
import { useMemo, useState } from "react";
import { useAsync } from "../_hooks/useAsync";
import { useBlobUrl } from "../_hooks/useBlobUrl";
import { Switch } from "../_components/Switch";
import { TextTool, type TextProblem } from "../_components/TextTool";

const DEFAULTS = {
    mode: "encode" as "encode" | "decode",
    urlSafe: false,
    dataUri: false,
    wrap: false,
};

/** A file inside Base64: a picture is shown, anything else is offered. */
function FileView({ blob, name }: { blob: Blob; name: string }) {
    const { locale } = useAppProvider();
    const t = useText(encodeMessages);
    const code = useText(codeMessages);
    const url = useBlobUrl(blob.type.startsWith("image/") ? blob : null);
    return (
        <div className="flex size-full flex-col items-center justify-center gap-4 p-6 text-center">
            {url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt={getAlt(name)} className="checker max-h-[70%] max-w-full border border-line-2 object-contain" />
            ) : (
                <FileIcon className="size-8 text-tx-3" />
            )}
            <p className="text-[0.8125rem] text-tx-2">{t.binary}</p>
            <HudButton icon={Download} onClick={() => downloadBlob(blob, name)}>
                {code.download} · {formatBytes(blob.size, locale)}
            </HudButton>
        </div>
    );
}

export function Base64Tool() {
    const { locale } = useAppProvider();
    const code = useText(codeMessages);
    const t = useText(encodeMessages);
    const [text] = useToolText("base64");
    const [settings, setSettings] = useToolSettings("base64", DEFAULTS);
    const { mode, urlSafe, dataUri, wrap } = settings;
    const isEncode = mode === "encode";
    const [file, setFile] = useState<File | null>(null);
    const source = isEncode ? file : null;

    const fileBytes = useAsync(
        source ? `${source.name}/${source.size}/${source.lastModified}` : "",
        source ? async () => new Uint8Array(await source.arrayBuffer()) : null,
        0,
    );
    const output = useMemo(() => {
        if (!isEncode) return "";
        const bytes = source ? fileBytes.value : text ? new TextEncoder().encode(text) : null;
        if (!bytes) return "";
        let result = bytesToBase64(bytes);
        if (urlSafe) result = result.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
        if (dataUri) return `data:${source ? source.type || "application/octet-stream" : "text/plain;charset=utf-8"};base64,${result}`;
        return wrap ? wrapLines(result, 76) : result;
    }, [isEncode, source, fileBytes.value, text, urlSafe, dataUri, wrap]);

    const decoded = useMemo(() => {
        if (isEncode || !text.trim()) return null;
        const uri = splitDataUri(text);
        if (uri && !uri.isBase64) {
            try {
                return { text: decodeURIComponent(uri.data), blob: null, name: "" };
            } catch {
                return null;
            }
        }
        const bytes = base64ToBytes(uri?.data ?? text);
        if (!bytes) return null;
        const plain = bytesToText(bytes);
        if (plain !== null) return { text: plain, blob: null, name: "" };
        const type = detectFileType(bytes);
        return {
            text: "",
            blob: new Blob([bytes], { type: type.type }),
            name: `file.${type.extension}`,
        };
    }, [isEncode, text]);
    const problems = useMemo<TextProblem[]>(() => {
        if (isEncode || decoded || !text.trim()) return [];
        const start = Math.max(0, text.search(/[^\w+/=\s-]/));
        const before = text.slice(0, start);
        return [
            {
                line: before.split("\n").length,
                column: start - before.lastIndexOf("\n"),
                start,
                end: start + 1,
                text: t.notBase64,
            },
        ];
    }, [isEncode, decoded, text, t]);

    return (
        <TextTool
            tool="base64"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "encode", icon: Binary, label: t.encode, hint: t.textToBase64 },
                { id: "decode", icon: Type, label: t.decode, hint: t.base64ToText },
            ]}
            onFile={(next) => {
                // A text file may hold Base64 to decode; any other gets encoded.
                if (!isEncode && /\.(txt|b64|pem)$/i.test(next.name)) {
                    void next.text().then((value) => openText("base64", { input: value }, next.name));
                    return;
                }
                setSettings({ mode: "encode" });
                setFile(next);
            }}
            inputView={
                source
                    ? {
                          meta: source.name,
                          bytes: source.size,
                          onClear: () => setFile(null),
                          node: (
                              <div className="flex size-full flex-col items-center justify-center gap-2 p-6 text-center">
                                  <FileIcon className="size-8 text-tx-3" />
                                  <p className="max-w-full truncate font-mono text-[0.8125rem]">{source.name}</p>
                                  <p className="font-mono text-xs text-tx-3">{formatBytes(source.size, locale)}</p>
                              </div>
                          ),
                      }
                    : undefined
            }
            output={isEncode ? output : (decoded?.text ?? "")}
            outputView={decoded?.blob ? <FileView blob={decoded.blob} name={decoded.name} /> : undefined}
            outputBytes={decoded?.blob?.size}
            primary={decoded?.blob ? "download" : "copy"}
            summaryHint={decoded?.blob ? decoded.name : undefined}
            onDownload={decoded?.blob ? () => downloadBlob(decoded.blob, decoded.name) : undefined}
            pending={fileBytes.pending}
            title={isEncode ? "Base64" : decoded?.blob ? decoded.name : code.text.toLowerCase()}
            problems={problems}
            chip={isEncode ? "b64" : "text"}
            showChange={isEncode}
            downloadName={isEncode ? "base64.txt" : "text.txt"}
            sections={
                isEncode
                    ? [
                          {
                              id: "options",
                              title: code.options,
                              value: [urlSafe && t.urlSafe, dataUri && t.dataUri, wrap && "76"].filter(Boolean).join(" · "),
                              accent: true,
                              body: (
                                  <>
                                      <Switch label={t.urlSafe} hint={t.urlSafeHint} checked={urlSafe} onChange={(next) => setSettings({ urlSafe: next, ...(next && { dataUri: false }) })} />
                                      <Switch label={t.dataUri} hint={t.dataUriHint} checked={dataUri} onChange={(next) => setSettings({ dataUri: next, ...(next && { urlSafe: false, wrap: false }) })} />
                                      <Switch label={t.wrap} hint={t.wrapHint} checked={wrap} onChange={(next) => setSettings({ wrap: next, ...(next && { dataUri: false }) })} />
                                  </>
                              ),
                          },
                      ]
                    : []
            }
        />
    );
}
