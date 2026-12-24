"use client";

import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { Choice, Label } from "@/components/hud";
import { decodeUrl, encodeUrl, parseUrl, type UrlScope } from "@/lib/code/encode";
import { useToolSettings, useToolText } from "@/lib/code/store";
import { format } from "@/lib/i18n";
import { codeMessages, encodeMessages } from "@/lib/i18n/code";
import { Braces, Globe, Link2, type LucideIcon, TextCursorInput, Unlink2 } from "lucide-react";
import { useMemo } from "react";
import { ResultRow } from "../_components/parts";
import { TextTool } from "../_components/TextTool";

const DEFAULTS = {
    mode: "decode" as "encode" | "decode",
    scope: "component" as UrlScope,
};

const SCOPE_ICONS: Record<UrlScope, LucideIcon> = { component: Braces, address: Globe, form: TextCursorInput };

export function UrlTool() {
    const code = useText(codeMessages);
    const t = useText(encodeMessages);
    const copy = useCopy();
    const [text] = useToolText("url");
    const [settings, setSettings] = useToolSettings("url", DEFAULTS);
    const { mode, scope } = settings;
    const isEncode = mode === "encode";

    const decoded = useMemo(() => (isEncode ? null : decodeUrl(text, scope)), [isEncode, text, scope]);
    const output = decoded ? decoded.text : encodeUrl(text, scope);
    const parts = useMemo(() => parseUrl(text), [text]);
    const scopeNames: Record<UrlScope, [string, string]> = {
        component: [t.component, t.componentHint],
        address: [t.address, t.addressHint],
        form: [t.form, t.formHint],
    };
    const scopes: UrlScope[] = isEncode ? ["component", "address", "form"] : ["component", "form"];
    const picked = scopes.includes(scope) ? scope : "component";
    const rows: [string, string][] = parts
        ? [[t.origin, parts.origin], [t.path, parts.path], ...(parts.hash ? [[t.hash, parts.hash] as [string, string]] : [])]
        : [];

    return (
        <TextTool
            tool="url"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "encode", icon: Link2, label: t.encode, hint: t.toPercent },
                { id: "decode", icon: Unlink2, label: t.decode, hint: t.fromPercent },
            ]}
            inputLanguage="url"
            outputLanguage="url"
            output={output}
            title={isEncode ? t.encode.toLowerCase() : t.decode.toLowerCase()}
            summaryHint={decoded?.broken ? format(t.broken, { n: decoded.broken }) : undefined}
            chip={isEncode ? "%20" : "a b"}
            downloadName="url.txt"
            sections={[
                {
                    id: "scope",
                    title: t.scope,
                    value: scopeNames[picked][0],
                    accent: true,
                    body: (
                        <Choice
                            label={t.scope}
                            columns={scopes.length}
                            value={picked}
                            onChange={(next) => setSettings({ scope: next })}
                            options={scopes.map((value) => ({
                                value,
                                label: scopeNames[value][0],
                                hint: scopeNames[value][1],
                                icon: SCOPE_ICONS[value],
                            }))}
                        />
                    ),
                },
            ]}
        >
            {parts && (
                <section className="mt-5 rounded-md border border-line-2 bg-panel">
                    <h2 className="label border-b border-line-2 bg-card px-3.5 py-2.5 text-[0.625rem] text-tx-3">{t.parts}</h2>
                    <ul>
                        {rows.map(([name, value]) => (
                            <ResultRow key={name} name={name} value={value} copyLabel={code.copy} onCopy={() => copy(value)} />
                        ))}
                    </ul>
                    <Label className="mt-3 mb-1 px-3.5">
                        {t.params}: {parts.params.length || t.noParams}
                    </Label>
                    <ul>
                        {parts.params.map(({ key, value }, i) => (
                            <ResultRow
                                key={i}
                                name={<span className="text-acc-tx normal-case">{key}</span>}
                                value={value}
                                copyLabel={code.copy}
                                onCopy={() => copy(value)}
                            />
                        ))}
                    </ul>
                </section>
            )}
        </TextTool>
    );
}
