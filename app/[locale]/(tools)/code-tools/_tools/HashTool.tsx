"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { Choice, Field, HudButton, Label, Note } from "@/components/hud";
import { getHash, HASH_NAMES, isSameHash } from "@/lib/code/hash";
import { openText, setText, useToolSettings, useToolText } from "@/lib/code/store";
import { getByteLength } from "@/lib/code/text";
import { formatBytes } from "@/lib/files";
import { format } from "@/lib/i18n";
import { codeMessages, hashMessages } from "@/lib/i18n/code";
import { Copy, FileIcon, FolderOpen, Type } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useAsync } from "../_hooks/useAsync";
import { CodeEditor } from "../_components/CodeEditor";
import { InputActions, ResultRow } from "../_components/parts";
import { Sheet } from "../_components/Sheet";
import { ToolFrame } from "../_components/ToolFrame";

const DEFAULTS = {
    mode: "text" as "text" | "file",
    output: "hex" as "hex" | "HEX" | "base64",
};

export function HashTool() {
    const { locale } = useAppProvider();
    const code = useText(codeMessages);
    const t = useText(hashMessages);
    const copy = useCopy();
    const [text, change] = useToolText("hash");
    const [settings, setSettings] = useToolSettings("hash", DEFAULTS);
    const { mode, output } = settings;
    const [file, setFile] = useState<File | null>(null);
    const [secret, setSecret] = useState("");
    const [expected, setExpected] = useState("");
    const fileInput = useRef<HTMLInputElement>(null);

    const isFile = mode === "file";
    const result = useAsync(
        JSON.stringify([isFile ? [file?.name, file?.size, file?.lastModified] : text, secret, output]),
        isFile && !file
            ? null
            : async () => {
                  const data = isFile ? new Uint8Array(await file!.arrayBuffer()) : new TextEncoder().encode(text);
                  return HASH_NAMES.map((name) => ({ name, value: getHash(name, data, { secret, output }) }));
              },
        isFile ? 0 : 60,
    );
    const hashes = useMemo(() => result.value ?? HASH_NAMES.map((name) => ({ name, value: "" })), [result.value]);
    const main = hashes.find(({ name }) => name === "SHA-256")!;
    const match = expected.trim() ? hashes.find(({ value }) => value && isSameHash(expected, value)) : undefined;
    const size = isFile ? (file?.size ?? 0) : getByteLength(text);

    const pickFile = (next: File) => {
        setSettings({ mode: "file" });
        setFile(next);
    };
    const receive = (value: string) => {
        setSettings({ mode: "text" });
        openText("hash", { input: value });
    };

    return (
        <ToolFrame
            tool="hash"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "text", icon: Type, label: code.text, hint: t.textHint },
                { id: "file", icon: FileIcon, label: code.file, hint: t.fileHint },
            ]}
            onText={receive}
            onFile={pickFile}
            recent={{ title: "", info: null }}
            sections={[
                {
                    id: "compare",
                    title: t.compare,
                    value: match ? format(t.same, { name: match.name }) : undefined,
                    accent: true,
                    body: (
                        <>
                            <Field label={t.expected} placeholder={t.expected} value={expected} onChange={(e) => setExpected(e.target.value)} />
                            {expected.trim() && (
                                <Note tone={match ? "ok" : "err"}>
                                    {match ? format(t.same, { name: match.name }) : t.different}
                                </Note>
                            )}
                        </>
                    ),
                },
                {
                    id: "output",
                    title: t.outputFormat,
                    value: output,
                    accent: true,
                    body: (
                        <Choice
                            label={t.outputFormat}
                            value={output}
                            onChange={(next) => setSettings({ output: next })}
                            options={[
                                { value: "hex", label: "hex" },
                                { value: "HEX", label: "HEX" },
                                { value: "base64", label: "Base64" },
                            ]}
                        />
                    ),
                },
                {
                    id: "hmac",
                    title: t.hmac,
                    value: secret ? t.on : t.off,
                    accent: secret !== "",
                    body: (
                        <div>
                            <Label>{t.hmacSecret}</Label>
                            <Field label={t.hmacSecret} type="password" value={secret} onChange={(e) => setSecret(e.target.value)} />
                            <p className="mt-2 text-xs text-tx-3">{t.hmacNote} {code.privateNote}</p>
                        </div>
                    ),
                },
            ]}
            summary={{
                label: secret ? "HMAC-SHA-256" : "SHA-256",
                value: main.value ? `${main.value.slice(0, 12)}…` : "–",
                hint: isFile ? (file?.name ?? t.chooseFile) : formatBytes(size, locale),
                ...(expected.trim() && { tag: { tone: match ? ("ok" as const) : ("err" as const), text: match ? "=" : "≠" } }),
            }}
            buttons={
                <HudButton kind="primary" size="lg" icon={Copy} disabled={!main.value} onClick={() => copy(main.value)}>
                    {t.copyMain}
                </HudButton>
            }
            readout={{
                before: [code.input, isFile && !file ? "–" : formatBytes(size, locale)],
                after: [t.results, String(HASH_NAMES.length)],
                hint: { text: code.privateNote },
            }}
        >
            <div className="flex min-h-0 flex-1 flex-col gap-4">
                <Sheet
                    tag={code.input}
                    meta={isFile ? (file?.name ?? code.empty) : text ? formatBytes(size, locale) : code.empty}
                    className="h-45 shrink-0 lg:h-auto lg:min-h-35 lg:flex-1 lg:shrink"
                    actions={
                        <InputActions
                            onText={receive}
                            onFile={pickFile}
                            onClear={(isFile ? file : text) ? () => (isFile ? setFile(null) : setText("hash", "")) : undefined}
                        />
                    }
                >
                    {isFile ? (
                        <button
                            type="button"
                            onClick={() => fileInput.current?.click()}
                            className="flex size-full flex-col items-center justify-center gap-2 text-tx-2 hover:text-tx"
                        >
                            {file ? <FileIcon className="size-7 text-acc-tx" /> : <FolderOpen className="size-7" />}
                            <span className="max-w-full truncate px-4 font-mono text-[0.8125rem]">{file?.name ?? t.chooseFile}</span>
                        </button>
                    ) : (
                        <CodeEditor label={code.input} value={text} onChange={change} placeholder={code.pasteHint} numbers={false} />
                    )}
                    <input
                        ref={fileInput}
                        type="file"
                        aria-label={t.chooseFile}
                        className="hidden"
                        onChange={(e) => {
                            const next = e.target.files?.[0];
                            e.target.value = "";
                            if (next) pickFile(next);
                        }}
                    />
                </Sheet>
                <Sheet tag={secret ? "HMAC" : t.results} focus className="shrink-0" bodyClassName="overflow-visible">
                    <ul>
                        {hashes.map(({ name, value }) => (
                            <ResultRow
                                key={name}
                                name={name}
                                value={value}
                                active={match?.name === name || (!match && name === "SHA-256")}
                                tone={match?.name === name ? "ok" : undefined}
                                copyLabel={code.copy}
                                onCopy={() => value && copy(value)}
                            />
                        ))}
                    </ul>
                </Sheet>
                <p className="text-xs text-tx-3">{t.weak}</p>
            </div>
        </ToolFrame>
    );
}
