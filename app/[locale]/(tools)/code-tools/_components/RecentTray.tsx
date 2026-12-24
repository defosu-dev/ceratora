"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { clearRecent, codeStore, openRecent } from "@/lib/code/store";
import { formatRelative } from "@/lib/code/time";
import { getTool, type ToolId } from "@/lib/code/tools";
import { codeMessages } from "@/lib/i18n/code";
import { LOCALES } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** The current time, updated twice a minute. */
export function useNow(interval = 30_000) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), interval);
        return () => clearInterval(timer);
    }, [interval]);
    return now;
}

export function RecentTray({ active, className }: { active: ToolId | null; className?: string }) {
    const { locale } = useAppProvider();
    const t = useText(codeMessages);
    const router = useRouter();
    const recent = useStore(codeStore, (state) => state.recent);
    const session = useStore(codeStore, (state) =>
        active ? state.tools[active]?.session : undefined,
    );
    const now = useNow();
    return (
        <section aria-label={t.recent} className={cn("shrink-0 border-t border-line bg-bg px-4 pt-2.5 pb-4 lg:h-33 lg:px-5", className)}>
            <div className="flex h-7 items-center gap-4">
                <h2 className="label font-semibold">{t.recent}</h2>
                <p className="truncate text-xs text-tx-3">{recent.length > 0 ? t.recentNote : t.recentEmpty}</p>
                {recent.length > 0 && (
                    <button
                        type="button"
                        onClick={clearRecent}
                        className="label ml-auto flex h-7 items-center gap-2 px-1 text-[0.625rem] text-tx-2 hover:text-err"
                    >
                        <Trash2 className="size-3.5" />
                        {t.clear}
                    </button>
                )}
            </div>
            <ul className="no-scrollbar mt-2 flex gap-2.5 overflow-x-auto">
                {recent.map((item, i) => {
                    const tool = getTool(item.tool);
                    if (!tool) return null;
                    const isCurrent = item.id === session;
                    return (
                        <li key={item.id} className="w-49 shrink-0">
                            <button
                                type="button"
                                aria-current={isCurrent || undefined}
                                onClick={() => {
                                    openRecent(item);
                                    router.push(`/${locale}/code-tools/${item.tool}`);
                                }}
                                className={cn(
                                    "block w-full rounded-md border bg-card px-3 py-2 text-left transition-colors",
                                    isCurrent ? "border-acc/60" : "border-line-2 hover:border-line-3",
                                )}
                            >
                                <span className="flex items-center gap-2">
                                    <span className={cn("label text-[0.5625rem]", isCurrent ? "text-acc-tx" : "text-tx-3")}>
                                        {String(i + 1).padStart(2, "0")}
                                    </span>
                                    <tool.icon className="size-3.5 shrink-0 text-tx-2" />
                                    <span className="truncate text-xs font-medium">
                                        {tool.name[LOCALES.indexOf(locale)]} · {item.title}
                                    </span>
                                </span>
                                <span className="mt-2 flex justify-between gap-2 font-mono text-[0.6875rem] text-tx-3">
                                    <span className="truncate">{formatRelative(Math.min(item.time, now), now, locale)}</span>
                                    <span className="shrink-0 text-tx-2">{item.info}</span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
