"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { Brackets, HudButton, Label } from "@/components/hud";
import { detectTool, getFileTool } from "@/lib/code/detect";
import { openText, useSmartSettings } from "@/lib/code/store";
import { CODE_TOOLS, getTool, type ToolId } from "@/lib/code/tools";
import { format, LOCALES, plural } from "@/lib/i18n";
import { codeMessages, smartMessages } from "@/lib/i18n/code";
import { ArrowRight, Clipboard, ClipboardPaste, FolderOpen } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { useInputHandler } from "../_components/CodeShell";
import { CodeEditor } from "../_components/CodeEditor";
import { RecentTray } from "../_components/RecentTray";
import { Sheet } from "../_components/Sheet";
import { Switch } from "../_components/Switch";
import { SummaryCard } from "../_components/ToolFrame";
import { setPendingFavicon } from "./faviconFile";

const EXAMPLES: { tool: ToolId; short: string; text: string }[] = [
    {
        tool: "json",
        short: '{ "id": 4182 }',
        text: '{"user":{"id":4182,"name":"Mira K.","roles":["admin","editor"],"active":true,"plan":null},"limits":{"files":100,"size_mb":25}}',
    },
    {
        tool: "css",
        short: ".btn { … }",
        text: "/* Buttons */\n.btn {\n  color: #ffffff;\n  padding: 0px 16px;\n  margin: 0.50em 0;\n  background: #FF5B1F;\n}\n.btn:hover {\n  background: #ff8a3d;\n}\n\n/* Cards */\n.card {\n  border-radius: 12px;\n  box-shadow: 0 0 0 1px #2e2520;\n}\n",
    },
    {
        tool: "jwt",
        short: "eyJhbGciOi…",
        text: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MTgyIiwibmFtZSI6Ik1pcmEgSy4iLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NjU1MzEyMDAsImV4cCI6MTc2NTUzNDgwMH0.Qm9yZWRfc2lnbmF0dXJlX2V4YW1wbGVfMTIz",
    },
    {
        tool: "svg",
        short: "<svg viewBox…",
        text: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24.000">\n  <!-- Generator: Sketch 98 -->\n  <circle cx="12" cy="12" r="12" fill="#FF5B1F"/>\n  <path transform="translate(4.8 4.8) scale(0.6000)" d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.3800-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" stroke="#1A0A04" stroke-width="2" fill="none"/>\n</svg>',
    },
    { tool: "base64", short: "SGVsbG8=", text: "SGVsbG8sIENlcmF0b3JhIQ==" },
    { tool: "timestamp", short: "1765531200", text: "1765531200" },
    { tool: "url", short: "a%20b", text: "https://example.com/search?q=a%20b&lang=uk#top" },
    { tool: "color", short: "#FF5B1F", text: "#FF5B1F" },
];

export function SmartPaste() {
    const { locale } = useAppProvider();
    const t = useText(smartMessages);
    const code = useText(codeMessages);
    const router = useRouter();
    const [settings, setSettings] = useSmartSettings();
    /** A text that waits for a choice. */
    const [waiting, setWaiting] = useState<{ text: string; fileName?: string; tool: ToolId | null } | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const language = LOCALES.indexOf(locale);
    const getName = (id: ToolId) => getTool(id)!.name[language];

    const open = (tool: ToolId, text: string, fileName?: string) => {
        openText(tool, { [tool === "diff" ? "before" : tool === "regex" ? "text" : "input"]: text }, fileName);
        router.push(`/${locale}/code-tools/${tool}`);
    };

    const receive = (text: string, fileName?: string) => {
        if (text.trim() === "") return;
        const tool = (fileName && getFileTool(fileName)) || detectTool(text);
        if (tool === "regex") {
            // A pattern goes to its own field.
            openText("regex", { pattern: text.trim() });
            router.push(`/${locale}/code-tools/regex`);
        } else if (tool && settings.autoOpen) open(tool, text, fileName);
        else setWaiting({ text, fileName, tool });
    };

    const receiveFile = (file: File) => {
        if (file.type.startsWith("image/") && !file.type.includes("svg")) {
            setPendingFavicon(file);
            router.push(`/${locale}/code-tools/favicon`);
            return;
        }
        void file.text().then((text) => receive(text, file.name));
    };
    useInputHandler(receive, receiveFile);

    const paste = () =>
        navigator.clipboard.readText().then(receive, () => toast.info(code.clipboardBlocked));

    const steps = [
        [t.step1, t.step1Hint],
        [t.step2, t.step2Hint],
        [t.step3, t.step3Hint],
    ];

    return (
        <div className="flex h-full min-w-0 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_23.25rem] lg:grid-rows-[minmax(0,1fr)_auto]">
            <div className="min-h-0 flex-1 overflow-y-auto lg:contents">
                <div className="flex min-w-0 flex-col lg:row-span-2 lg:min-h-0">
                    <div className="stage min-h-0 flex-1 px-4 py-5 lg:overflow-y-auto lg:px-8 lg:py-6">
                        <div className="flex items-baseline gap-3">
                            <h1 className="label font-semibold text-acc-tx">{code.smartPaste}</h1>
                            <p className="text-xs text-tx-3">{t.summary}</p>
                        </div>
                        <div className="mx-auto mt-6 w-full max-w-150 lg:mt-8">
                            {waiting ? (
                                <Sheet
                                    tag={code.input}
                                    meta={waiting.fileName ?? (waiting.tool ? format(t.looksLike, { tool: getName(waiting.tool) }) : t.unknown)}
                                    focus
                                    className="h-75"
                                >
                                    <CodeEditor
                                        label={code.input}
                                        value={waiting.text}
                                        onChange={(text) =>
                                            setWaiting(text ? { ...waiting, text, tool: detectTool(text) } : null)
                                        }
                                    />
                                </Sheet>
                            ) : (
                                <div className="relative flex flex-col items-center rounded-md border border-dashed border-line-3 bg-panel px-5 py-10 text-center lg:py-12">
                                    <Brackets size={12} offset={7} />
                                    <span className="flex size-14 items-center justify-center rounded-md border border-acc/50 bg-acc/10 text-acc-tx">
                                        <ClipboardPaste className="size-6" />
                                    </span>
                                    <h2 className="mt-4 text-2xl font-semibold tracking-tight">{t.title}</h2>
                                    <p className="mt-1.5 text-[0.8125rem] text-tx-2">{t.subtitle}</p>
                                    <div className="mt-6 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row">
                                        <HudButton kind="primary" size="lg" icon={Clipboard} onClick={paste}>
                                            <span className="lg:hidden">{t.pasteShort}</span>
                                            <span className="hidden lg:inline">{t.paste}</span>
                                        </HudButton>
                                        <HudButton size="lg" icon={FolderOpen} onClick={() => fileInput.current?.click()}>
                                            {code.openFile}
                                        </HudButton>
                                    </div>
                                    <input
                                        ref={fileInput}
                                        type="file"
                                        aria-label={code.openFile}
                                        className="hidden"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            e.target.value = "";
                                            if (file) receiveFile(file);
                                        }}
                                    />
                                    <p className="label mt-5 text-[0.625rem] text-tx-3">.json .css .svg .yaml .sql .txt</p>
                                </div>
                            )}
                            <h2 className="label mt-7 mb-2.5 text-[0.625rem] text-tx-3">
                                {waiting ? code.tools : t.tryOne}
                            </h2>
                            {waiting ? (
                                <div className="flex flex-wrap gap-2">
                                    {CODE_TOOLS.filter(({ id }) => id !== "favicon").map((tool) => (
                                        <HudButton
                                            key={tool.id}
                                            size="sm"
                                            icon={tool.icon}
                                            onClick={() => open(tool.id, waiting.text, waiting.fileName)}
                                        >
                                            {tool.name[language]}
                                        </HudButton>
                                    ))}
                                </div>
                            ) : (
                                <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                                    {EXAMPLES.map(({ tool: id, short, text }) => {
                                        const tool = getTool(id)!;
                                        return (
                                            <li key={id}>
                                                <button
                                                    type="button"
                                                    onClick={() => open(id, text)}
                                                    className="block w-full rounded-md border border-line-2 bg-card px-3 py-2 text-left transition-colors hover:border-line-3"
                                                >
                                                    <span className="flex items-center gap-2 text-[0.8125rem] font-medium">
                                                        <tool.icon className="size-3.5 text-tx-2" />
                                                        {tool.name[language]}
                                                    </span>
                                                    <span className="mt-1 block truncate font-mono text-[0.6875rem] text-tx-3">{short}</span>
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                            <ul className="mt-6 grid grid-cols-2 gap-2 lg:hidden">
                                {CODE_TOOLS.map((tool) => (
                                    <li key={tool.id}>
                                        <Link
                                            href={`/${locale}/code-tools/${tool.id}`}
                                            className="flex h-10 items-center gap-2.5 rounded-sm border border-line-2 bg-card px-3 text-[0.8125rem]"
                                        >
                                            <tool.icon className="size-4 text-tx-2" />
                                            {tool.name[language]}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                    <RecentTray active={null} />
                </div>
                <aside className="min-h-0 bg-panel px-4 pt-3 pb-4 lg:overflow-y-auto lg:border-l lg:border-line lg:px-5">
                    <div className="mb-3 flex h-7 items-center gap-4">
                        <h2 className="label font-semibold">{t.detected}</h2>
                        <p className="truncate text-xs text-tx-3">
                            {waiting ? (waiting.tool ? getName(waiting.tool) : t.unknown) : t.nothingYet}
                        </p>
                    </div>
                    <Label>{t.how}</Label>
                    <ol className="mb-4 space-y-2">
                        {steps.map(([title, hint], i) => (
                            <li key={title} className="flex items-center gap-4 rounded-md border border-line-2 bg-card px-3.5 py-2">
                                <span className="label text-[0.625rem] text-acc-tx">0{i + 1}</span>
                                <span>
                                    <span className="block text-[0.8125rem] font-medium">{title}</span>
                                    <span className="block text-[0.6875rem] text-tx-3">{hint}</span>
                                </span>
                            </li>
                        ))}
                    </ol>
                    <div className="space-y-2">
                        <Switch
                            label={t.autoOpen}
                            hint={t.autoOpenHint}
                            checked={settings.autoOpen}
                            onChange={(autoOpen) => setSettings({ autoOpen })}
                        />
                        <Switch
                            label={t.keepRecent}
                            hint={t.keepRecentHint}
                            checked={settings.keepRecent}
                            onChange={(keepRecent) => setSettings({ keepRecent })}
                        />
                    </div>
                </aside>
            </div>
            <SummaryCard
                summary={
                    waiting
                        ? {
                              label: t.detected,
                              value: waiting.tool ? getName(waiting.tool) : "?",
                              hint: waiting.tool ? undefined : t.unknownHint,
                          }
                        : {
                              label: t.readyFor,
                              value: plural(locale, CODE_TOOLS.length, t.toolCount),
                              hint: t.anywhere,
                          }
                }
            >
                {waiting ? (
                    <>
                        <HudButton kind="dashed" size="lg" onClick={() => setWaiting(null)}>
                            {code.clear}
                        </HudButton>
                        <HudButton
                            kind="primary"
                            size="lg"
                            icon={ArrowRight}
                            disabled={!waiting.tool}
                            onClick={() => waiting.tool && open(waiting.tool, waiting.text, waiting.fileName)}
                        >
                            {format(t.openIn, { tool: waiting.tool ? getName(waiting.tool) : "…" })}
                        </HudButton>
                    </>
                ) : (
                    <HudButton kind="primary" size="lg" icon={Clipboard} onClick={paste}>
                        {t.pasteShort}
                    </HudButton>
                )}
            </SummaryCard>
        </div>
    );
}
