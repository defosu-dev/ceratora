"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useCopy } from "@/app/[locale]/_components/useCopy";
import { useText } from "@/app/[locale]/_components/useText";
import { HudButton, Note } from "@/components/hud";
import { decodeJwt, getJwtState, getTimeClaim, type Jwt, type VerifyResult, verifyJwt } from "@/lib/code/jwt";
import { openText, setText, useToolSettings, useToolText } from "@/lib/code/store";
import { formatDate, formatRelative, getOffsetName } from "@/lib/code/time";
import { format, plural } from "@/lib/i18n";
import { codeMessages, jwtMessages } from "@/lib/i18n/code";
import { cn } from "@/lib/utils";
import { Copy, ScanText, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { useAsync } from "../_hooks/useAsync";
import { CodeEditor } from "../_components/CodeEditor";
import { InputActions, Placeholder } from "../_components/parts";
import { useNow } from "../_components/RecentTray";
import { Sheet, SheetButton } from "../_components/Sheet";
import { Switch } from "../_components/Switch";
import { ToolFrame } from "../_components/ToolFrame";

const DEFAULTS = { mode: "decode" as "decode" | "verify", base64Secret: false };
const CLAIMS = ["iss", "sub", "aud", "name", "email", "role", "scope", "iat", "nbf", "exp"] as const;
const TIME_CLAIMS = ["iat", "nbf", "exp"] as const;

const prettify = (text: string) => JSON.stringify(JSON.parse(text), null, 2);

/** When the token was issued and expires, against the current moment. */
function Timeline({ jwt, now }: { jwt: Jwt; now: number }) {
    const t = useText(jwtMessages);
    const issued = getTimeClaim(jwt, "iat");
    const expires = getTimeClaim(jwt, "exp");
    if (issued === null || expires === null || expires <= issued) return null;
    const end = Math.max(now, expires);
    const place = (time: number) => `${Math.min(100, Math.max(0, ((time - issued) / (end - issued)) * 100))}%`;
    const isExpired = expires <= now;
    const lifeEnd = place(expires);
    return (
        <div className="px-3.5 pt-3 pb-4">
            <div className="relative h-4">
                <i className="absolute inset-x-0 top-1.5 h-1 bg-line-2" />
                <i className={cn("absolute top-1.5 left-0 h-1", isExpired ? "bg-tx-3" : "bg-ok")} style={{ width: isExpired ? lifeEnd : place(now) }} />
                <i className="absolute left-0 h-4 w-0.5 bg-tx-2" />
                <i className={cn("absolute h-4 w-0.5 -translate-x-full", isExpired ? "bg-err" : "bg-tx-2")} style={{ left: lifeEnd }} />
                {now >= issued && <i className="absolute h-4 w-0.5 -translate-x-full bg-acc" style={{ left: place(now) }} />}
            </div>
            <div className="label mt-1.5 flex justify-between gap-3 text-[0.5625rem] text-tx-3">
                <span>{t.issued}</span>
                {isExpired ? (
                    <>
                        <span className="text-err">{t.expired}</span>
                        <span className="text-acc-tx">{t.now}</span>
                    </>
                ) : (
                    <>
                        <span className="text-acc-tx">{t.now}</span>
                        <span>{t.exp}</span>
                    </>
                )}
            </div>
        </div>
    );
}

export function JwtTool() {
    const { locale } = useAppProvider();
    const code = useText(codeMessages);
    const t = useText(jwtMessages);
    const copy = useCopy();
    const now = useNow(1000);
    const [text, change] = useToolText("jwt");
    const [settings, setSettings] = useToolSettings("jwt", DEFAULTS);
    const { mode, base64Secret } = settings;
    /** Only in memory of this page. */
    const [key, setKey] = useState("");

    const decoded = useMemo(() => (text.trim() ? decodeJwt(text) : null), [text]);
    const jwt = decoded && typeof decoded === "object" ? decoded : null;
    const errors = { shape: t.shape, header: t.badHeader, payload: t.badPayload, encrypted: t.encrypted };
    const error = typeof decoded === "string" ? errors[decoded] : null;
    const isShared = jwt?.algorithm.startsWith("HS") ?? true;

    const check = useAsync<VerifyResult>(
        JSON.stringify([jwt?.token, key, base64Secret]),
        jwt && key ? () => verifyJwt(jwt, key, { base64Secret }) : null,
    );
    const verdict = check.pending ? null : check.value;
    const verdictText = verdict && {
        valid: t.signatureValid,
        invalid: t.signatureInvalid,
        badKey: t.badKey,
        unsupported: format(t.unsupported, { alg: jwt?.algorithm ?? "" }),
    }[verdict];

    const state = jwt && getJwtState(jwt, now);
    const stateName = state && { expired: t.expired, active: t.active, early: t.early, endless: t.endless }[state];
    const expires = jwt && getTimeClaim(jwt, "exp");
    const starts = jwt && getTimeClaim(jwt, "nbf");
    const moment = state === "early" ? starts : expires;
    const when = moment ? `${formatDate(moment, locale)} · ${formatRelative(moment, now, locale)}` : "";
    const payload = useMemo(() => (jwt ? prettify(jwt.payloadText) : ""), [jwt]);
    const header = useMemo(() => (jwt ? prettify(jwt.headerText) : ""), [jwt]);
    const known = jwt ? CLAIMS.filter((claim) => jwt.payload[claim] !== undefined) : [];
    const tone = state === "expired" || state === "early" ? "err" : "ok";

    const receive = (value: string) => openText("jwt", { input: value.trim() });
    const showValue = (claim: (typeof CLAIMS)[number]) => {
        const time = TIME_CLAIMS.includes(claim as "iat") ? getTimeClaim(jwt!, claim as "iat") : null;
        if (time !== null) return formatDate(time, locale);
        const value = jwt!.payload[claim];
        return typeof value === "string" ? value : JSON.stringify(value);
    };

    return (
        <ToolFrame
            tool="jwt"
            mode={mode}
            onMode={(next) => setSettings({ mode: next })}
            modes={[
                { id: "decode", icon: ScanText, label: t.decode, hint: t.decodeHint },
                { id: "verify", icon: ShieldCheck, label: t.verify, hint: t.verifyHint },
            ]}
            onText={receive}
            recent={{ title: "", info: null }}
            sections={[
                {
                    id: "verify",
                    title: t.verify,
                    value: verdictText ?? t.notChecked,
                    accent: verdict === "valid",
                    body: (
                        <>
                            <div>
                                <label htmlFor="jwt-key" className="label mb-2 flex justify-between text-tx-3">
                                    {isShared ? t.secret : t.publicKey}
                                    {jwt && <span>{jwt.algorithm}</span>}
                                </label>
                                <textarea
                                    id="jwt-key"
                                    value={key}
                                    onChange={(e) => setKey(e.target.value)}
                                    rows={isShared ? 1 : 5}
                                    spellCheck={false}
                                    autoComplete="off"
                                    className={cn(
                                        "block w-full resize-none border border-line-2 bg-panel px-2.5 py-1.5 font-mono text-base outline-none focus:border-acc lg:text-xs lg:leading-5",
                                        isShared && "[-webkit-text-security:disc]",
                                    )}
                                />
                                <p className="mt-2 text-xs text-tx-3">{t.keyNote}</p>
                            </div>
                            {isShared && (
                                <Switch label={t.base64Secret} checked={base64Secret} onChange={(next) => setSettings({ base64Secret: next })} />
                            )}
                            {verdictText && <Note tone={verdict === "valid" ? "ok" : "err"}>{verdictText}</Note>}
                        </>
                    ),
                },
            ]}
            summary={{
                label: t.token,
                value: stateName ?? (error ? "?" : "–"),
                hint: error ?? (jwt ? when || t.notChecked : code.waiting),
                ...(jwt && tone === "err" && { tone: "err" as const }),
                ...(verdict && jwt && {
                    tag: { tone: verdict === "valid" ? ("ok" as const) : ("err" as const), text: verdict === "valid" ? "✓" : "✕" },
                }),
                meter: { value: jwt ? 1 : 0, tone },
            }}
            buttons={
                mode === "verify" && jwt ? (
                    <HudButton kind="primary" size="lg" icon={ShieldCheck} onClick={() => document.getElementById("jwt-key")?.focus()}>
                        {t.verify}
                    </HudButton>
                ) : (
                    <HudButton kind="primary" size="lg" icon={Copy} disabled={!jwt} onClick={() => copy(payload)}>
                        {t.copyPayload}
                    </HudButton>
                )
            }
            readout={{
                before: [t.status, jwt ? `${t.decoded} · ${jwt.algorithm}` : (error ? "?" : "–")],
                ...(jwt && {
                    after: [t.expiry, moment ? `${stateName} · ${formatRelative(moment, now, locale)}` : t.endless] as [string, string],
                    ...(tone === "err" && { tone: "err" as const }),
                }),
                hint: { text: verdictText ?? t.notChecked },
            }}
        >
            <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-2">
                <div className="flex min-h-0 min-w-0 flex-col gap-4">
                    <Sheet
                        tag={t.token}
                        error={error !== null}
                        meta={jwt ? plural(locale, jwt.token.length, t.charCount) : error ? "?" : code.empty}
                        className="h-55 shrink-0 lg:h-65"
                        actions={<InputActions onText={receive} accept=".jwt,.txt" onClear={text ? () => setText("jwt", "") : undefined} />}
                    >
                        <CodeEditor label={t.token} value={text} onChange={change} language="jwt" numbers={false} placeholder="eyJhbGciOi…" className="pb-7" />
                        <div className="label absolute inset-x-0 bottom-0 flex gap-4 bg-panel px-3.5 py-2 text-[0.5625rem] text-tx-3">
                            {[
                                ["bg-sy-kw", t.header],
                                ["bg-sy-num", t.payload],
                                ["bg-sy-str", t.signature],
                            ].map(([color, name]) => (
                                <span key={name} className="flex items-center gap-1.5">
                                    <i className={cn("size-2.5 rounded-xs", color)} />
                                    {name}
                                </span>
                            ))}
                        </div>
                    </Sheet>
                    <section className="min-h-0 flex-1 overflow-y-auto rounded-md border border-line-2 bg-panel">
                        <h2 className="label px-3.5 pt-3 pb-1 text-[0.625rem] text-tx-3">
                            {format(t.claims, { zone: getOffsetName(now) })}
                        </h2>
                        {error && <Note tone="err" className="m-3.5">{error}</Note>}
                        {jwt && (
                            <>
                                <dl>
                                    {known.map((claim) => (
                                        <div key={claim} className="flex items-baseline gap-4 border-b border-line px-3.5 py-1.5 text-xs">
                                            <dt className="flex w-32 shrink-0 gap-4">
                                                <span className="w-11 font-mono font-medium">{claim}</span>
                                                <span className="text-tx-3">{t[claim]}</span>
                                            </dt>
                                            <dd className={cn("ml-auto text-right font-mono font-medium break-words", claim === "exp" && state === "expired" && "text-err")}>
                                                {showValue(claim)}
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                                <Timeline jwt={jwt} now={now} />
                            </>
                        )}
                    </section>
                </div>
                <div className="flex min-h-0 min-w-0 flex-col gap-4">
                    <Sheet
                        tag={t.header}
                        meta={jwt ? `alg ${jwt.algorithm}` : code.empty}
                        className="h-37 shrink-0"
                        actions={<SheetButton icon={Copy} label={code.copy} disabled={!jwt} onClick={() => copy(header)} />}
                    >
                        {jwt && <CodeEditor label={t.header} value={header} language="json" />}
                    </Sheet>
                    <Sheet
                        tag={t.payload}
                        focus={jwt !== null}
                        meta={jwt ? plural(locale, Object.keys(jwt.payload).length, t.claimCount) : code.empty}
                        className="h-75 lg:h-auto lg:flex-1"
                        actions={<SheetButton icon={Copy} label={code.copy} disabled={!jwt} onClick={() => copy(payload)} />}
                    >
                        {jwt ? <CodeEditor label={t.payload} value={payload} language="json" /> : <Placeholder title={code.waiting} />}
                    </Sheet>
                </div>
            </div>
        </ToolFrame>
    );
}
