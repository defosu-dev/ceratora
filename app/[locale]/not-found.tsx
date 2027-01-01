"use client";

import { Glitch } from "@/components/decor/glitch";
import { Brackets, HudButton, Tag } from "@/components/hud";
import { Ruler } from "@/components/hud/ruler";
import { LOCALES } from "@/lib/i18n";
import { homeMessages, notFoundMessages } from "@/lib/i18n/home";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppProvider } from "./_components/AppProvider";
import { CODE_ROWS, IMAGE_ROWS } from "./_components/toolRows";
import { ToolSearch } from "./_components/ToolSearch";
import { useText } from "./_components/useText";

const POPULAR = [IMAGE_ROWS[0], IMAGE_ROWS[1], IMAGE_ROWS[5], CODE_ROWS[0], CODE_ROWS[3]];

export default function NotFound() {
    const { locale } = useAppProvider();
    const t = useText(notFoundMessages);
    const home = useText(homeMessages);
    const pathname = usePathname();
    const language = LOCALES.indexOf(locale);
    return (
        <div className="stage flex h-full flex-col overflow-y-auto">
            <div className="mx-auto grid w-full max-w-310 flex-1 content-start items-center gap-x-20 gap-y-8 px-4 py-9 lg:grid-cols-[minmax(0,1fr)_32.5rem] lg:content-center lg:px-5">
                <div className="lg:order-2">
                    <p className="mb-9 flex items-center gap-3.5 font-mono text-sm font-medium lg:mb-12">
                        <span className="hidden lg:inline">not-found.html</span>
                        <Tag tone="err" dot>
                            {t.tag}
                        </Tag>
                    </p>
                    <div className="relative mx-6 flex h-54 flex-col items-center justify-center border border-dashed border-line-3 bg-panel lg:mx-0 lg:h-100">
                        <Brackets size={13} offset={8} />
                        <div className="hidden lg:block">
                            <Ruler length={404} size={520} />
                            <Ruler length={404} size={400} vertical />
                        </div>
                        <span aria-hidden className="scanlines absolute inset-0 opacity-35 dark:opacity-100" />
                        <Glitch className="animate-rise font-mono text-[6.5rem] leading-none font-bold tracking-tighter lg:text-[12rem]">404</Glitch>
                        <i aria-hidden className="slashes mt-5 h-2.5 w-38 text-acc lg:mt-8 lg:w-70" />
                    </div>
                    <div className="mt-7 hidden items-end gap-4 lg:flex">
                        <div className="min-w-0">
                            <p className="label text-[0.625rem] text-tx-3">{t.requested}</p>
                            <p className="truncate font-mono text-sm text-tx-2">{pathname}</p>
                        </div>
                        <ArrowRight className="mb-0.5 size-4 shrink-0 text-tx-3" />
                        <div className="shrink-0">
                            <p className="label text-[0.625rem] text-err">{t.result}</p>
                            <p className="font-mono text-sm font-medium text-err">404 · 0 B</p>
                        </div>
                    </div>
                </div>
                <div className="min-w-0">
                    <p className="label font-semibold text-acc-tx">{t.error}</p>
                    <h1 className="mt-2 text-3xl leading-9 font-bold tracking-tight text-balance lg:text-[3.25rem] lg:leading-14">{t.title}</h1>
                    <p className="mt-3 max-w-115 text-sm leading-5.5 text-tx-2 lg:text-[1.0625rem] lg:leading-[1.65rem]">{t.intro}</p>
                    <ToolSearch shortcut withImages placeholder={t.search} className="mt-6 max-w-115 [&_input]:text-base lg:[&_input]:text-[0.8125rem] [&_label]:h-11" />
                    <p className="label mt-8 mb-2 text-[0.625rem] font-semibold text-tx-3">{t.popular}</p>
                    <ul className="max-w-115">
                        {POPULAR.map(({ path, icon: Icon, title }, i) => (
                            <li key={title[1]} className="border-t border-line">
                                <Link href={`/${locale}${path}`} className="group flex h-11.5 items-center gap-4 text-sm font-medium">
                                    <span className="label w-4 text-[0.625rem] text-tx-3">0{i + 1}</span>
                                    <Icon className="size-4 text-tx-2 group-hover:text-acc-tx" />
                                    <span className="flex-1 truncate">{title[language]}</span>
                                    <ArrowRight className="size-4 text-tx-3 group-hover:text-tx" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <HudButton asChild kind="primary" size="lg" className="mt-6 w-full sm:w-auto">
                        <Link href={`/${locale}`}>
                            <ArrowLeft className="size-4" />
                            {t.back}
                            <Brackets />
                        </Link>
                    </HudButton>
                </div>
            </div>
            <footer className="shrink-0 border-t border-line">
                <div className="label mx-auto flex w-full max-w-310 flex-wrap justify-between gap-x-6 px-4 py-5 text-[0.625rem] text-tx-3 lg:px-5">
                    <p>© 2027 Ceratora</p>
                    <p>{home.footerNote}</p>
                </div>
            </footer>
        </div>
    );
}
