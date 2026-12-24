"use client";

import { HudButton, IconButton, Kbd, Segmented, Tag } from "@/components/hud";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatBytes } from "@/lib/files";
import { format, LOCALE_NAMES, LOCALES, plural } from "@/lib/i18n";
import { shellMessages } from "@/lib/i18n/shell";
import { useBatchStatus } from "@/lib/image/store";
import { cn } from "@/lib/utils";
import {
    Code2,
    Download,
    Globe,
    Image as ImageIcon,
    Info,
    Layers,
    Menu,
    Moon,
    RefreshCw,
    Sun,
    WifiOff,
    X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { useAppProvider } from "./AppProvider";
import { usePwa } from "./PwaProvider";
import { ToolSearch } from "./ToolSearch";
import { useText } from "./useText";

const useMounted = () =>
    useSyncExternalStore(
        () => () => {},
        () => true,
        () => false,
    );

function BatchChip() {
    const { locale } = useAppProvider();
    const t = useText(shellMessages);
    const { count, bytes, progress } = useBatchStatus();
    return (
        <Link
            href={`/${locale}/image-tools`}
            className="flex h-7 w-67 items-center gap-2 border border-line-2 bg-card px-2.5 transition-colors hover:border-line-3"
        >
            <Layers className="size-3.5 text-tx-3" />
            <span className="label text-[0.625rem] text-tx-3">{t.batch}</span>
            <span className="truncate font-mono text-xs">
                {progress !== null
                    ? format(t.working, { p: Math.round(progress * 100) })
                    : count > 0
                      ? `${plural(locale, count, t.files)} · ${formatBytes(bytes)}`
                      : t.noFiles}
            </span>
            <i
                className={cn(
                    "ml-auto size-1.5 shrink-0 rounded-full",
                    progress !== null
                        ? "animate-node bg-acc"
                        : count > 0
                          ? "bg-ok"
                          : "bg-line-3",
                )}
            />
        </Link>
    );
}

function PwaActions({ stacked }: { stacked?: boolean }) {
    const t = useText(shellMessages);
    const mounted = useMounted();
    const { isOnline, canInstall, updateAvailable, promptInstall, applyUpdate } =
        usePwa();
    if (!mounted) return null;
    return (
        <>
            {!isOnline && (
                <Tag tone="acc" className={cn(stacked && "h-8 justify-center")}>
                    <WifiOff className="size-3" />
                    {t.offline}
                </Tag>
            )}
            {updateAvailable && (
                <HudButton size="sm" icon={RefreshCw} onClick={applyUpdate} title={t.updateAvailable}>
                    {t.updateAction}
                </HudButton>
            )}
            {canInstall &&
                (stacked ? (
                    <HudButton size="sm" icon={Download} onClick={() => void promptInstall()}>
                        {t.install}
                    </HudButton>
                ) : (
                    <IconButton
                        icon={Download}
                        label={t.install}
                        onClick={() => void promptInstall()}
                    />
                ))}
        </>
    );
}

function ShortcutList() {
    const t = useText(shellMessages);
    const rows: [string, string[]][] = [
        [t.scPreview, ["V"]],
        [t.scCrop, ["C"]],
        [t.scCompare, ["X"]],
        [t.scDraw, ["B", "E", "L"]],
        [t.scHold, [t.space]],
        [t.scUndo, ["Ctrl Z", "Ctrl ⇧ Z"]],
        [t.scRename, ["F2"]],
        [t.scPaste, ["Ctrl V"]],
        [t.scTools, ["Ctrl K"]],
    ];
    return (
        <dl className="space-y-1.5">
            {rows.map(([label, keys]) => (
                <div key={label} className="flex items-center justify-between gap-4">
                    <dt className="text-xs text-tx-2">{label}</dt>
                    <dd className="flex gap-1">
                        {keys.map((key) => (
                            <Kbd key={key}>{key}</Kbd>
                        ))}
                    </dd>
                </div>
            ))}
        </dl>
    );
}

function Credit() {
    const t = useText(shellMessages);
    return (
        <p className="text-xs text-tx-3">
            {t.developedBy}{" "}
            <a
                href="https://github.com/defosu-dev"
                target="_blank"
                rel="noreferrer"
                className="text-tx-2 underline underline-offset-2 hover:text-tx"
            >
                defosu-dev
            </a>
        </p>
    );
}

function MobileMenu({ onClose }: { onClose: () => void }) {
    const { locale, theme, setLocale, toggleTheme } = useAppProvider();
    const t = useText(shellMessages);
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);
    return (
        <div className="fixed inset-x-0 top-14 bottom-0 z-40 lg:hidden">
            <button
                type="button"
                aria-label={t.close}
                onClick={onClose}
                className="absolute inset-0 animate-fade bg-black/50"
            />
            <div
                role="dialog"
                aria-modal="true"
                aria-label={t.menu}
                className="relative max-h-full animate-fade space-y-5 overflow-y-auto border-b border-line bg-panel p-4"
            >
                <ToolSearch withImages onPick={onClose} className="[&_label]:h-10" />
                <div>
                    <p className="label mb-2 text-tx-3">{t.language}</p>
                    <Segmented
                        label={t.language}
                        value={locale}
                        onChange={(next) => {
                            onClose();
                            setLocale(next);
                        }}
                        options={LOCALES.map((value) => ({
                            value,
                            label: LOCALE_NAMES[value],
                        }))}
                        className="[&_button]:h-10"
                    />
                </div>
                <div>
                    <p className="label mb-2 text-tx-3">{t.theme}</p>
                    <Segmented
                        label={t.theme}
                        value={theme}
                        onChange={(next) => next !== theme && toggleTheme()}
                        options={[
                            { value: "light", label: t.themeLight },
                            { value: "dark", label: t.themeDark },
                        ]}
                        className="[&_button]:h-10"
                    />
                </div>
                <div className="flex flex-col gap-2 empty:hidden">
                    <PwaActions stacked />
                </div>
                <div className="flex items-center justify-between border-t border-line pt-4">
                    <Link
                        href={`/${locale}`}
                        onClick={onClose}
                        className="text-sm underline underline-offset-4"
                    >
                        {t.home}
                    </Link>
                    <Credit />
                </div>
            </div>
        </div>
    );
}

export default function AppShell({ children }: { children: ReactNode }) {
    const { locale, theme, toggleTheme, setLocale } = useAppProvider();
    const t = useText(shellMessages);
    const pathname = usePathname();
    const mounted = useMounted();
    const [menuOpen, setMenuOpen] = useState(false);

    const tabs = [
        { num: "01", href: `/${locale}/image-tools`, label: t.images, icon: ImageIcon },
        { num: "02", href: `/${locale}/code-tools`, label: t.code, icon: Code2 },
    ];
    const isImages = pathname.startsWith(tabs[0].href);
    const isCode = pathname.startsWith(tabs[1].href);
    const isTool = isImages || isCode;

    return (
        <div className="flex h-dvh w-full flex-col overflow-hidden bg-bg">
            <a
                href="#content"
                className="label absolute top-2 left-2 z-60 -translate-y-16 bg-act px-3 py-2 text-on-act focus:translate-y-0"
            >
                {t.skip}
            </a>
            <header className="relative z-50 flex h-14 shrink-0 items-center border-b border-line bg-bg pl-3 lg:pl-5">
                <Link
                    href={`/${locale}`}
                    aria-label={`Ceratora, ${t.home}`}
                    className="flex items-center gap-2.5 pr-3 lg:w-41.5 lg:border-r lg:border-line-2 lg:pr-0"
                >
                    <Image
                        src="/logo.svg"
                        unoptimized
                        alt=""
                        width={32}
                        height={32}
                        className="shrink-0 rounded-md"
                        priority
                    />
                    <span className="hidden text-[1.0625rem] font-semibold tracking-tight lg:inline">
                        Ceratora
                    </span>
                </Link>
                <nav className="flex h-full lg:ml-3.5">
                    {tabs.map((tab) => {
                        const active = pathname.startsWith(tab.href);
                        return (
                            <Link
                                key={tab.href}
                                href={tab.href}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "relative flex h-full items-center gap-2 px-2.5 text-sm transition-colors sm:gap-2.5 sm:px-3.5",
                                    active
                                        ? "bg-raise font-medium text-tx"
                                        : "text-tx-2 hover:text-tx",
                                )}
                            >
                                <span
                                    className={cn(
                                        "label hidden text-[0.625rem] xs:inline",
                                        active ? "text-acc-tx" : "text-tx-3",
                                    )}
                                >
                                    {tab.num}
                                </span>
                                <tab.icon className="size-4" />
                                {tab.label}
                                {active && (
                                    <i className="absolute inset-x-0 -bottom-px h-0.5 bg-acc" />
                                )}
                            </Link>
                        );
                    })}
                </nav>
                <div className="ml-3.5 hidden lg:block">
                    {isCode || !isTool ? (
                        <ToolSearch shortcut withImages={!isTool} className="w-67" />
                    ) : (
                        <BatchChip />
                    )}
                </div>
                <div className="ml-auto hidden items-center gap-2 pr-5 lg:flex">
                    <PwaActions />
                    <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                            <button
                                type="button"
                                aria-label={t.language}
                                className="label flex h-8 items-center gap-1.5 border border-line-2 px-2 transition-colors hover:border-line-3"
                            >
                                <Globe className="size-4 text-tx-2" />
                                {locale}
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {LOCALES.map((value) => (
                                <DropdownMenuItem
                                    key={value}
                                    onClick={() => setLocale(value)}
                                    className={cn(value === locale && "text-acc-tx")}
                                >
                                    {LOCALE_NAMES[value]}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <IconButton
                        icon={mounted && theme === "light" ? Moon : Sun}
                        label={t.toggleTheme}
                        onClick={toggleTheme}
                    />
                    <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                            <IconButton icon={Info} label={t.info} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-80 space-y-3 p-4">
                            <p className="label text-tx-3">{t.shortcuts}</p>
                            <ShortcutList />
                            <div className="border-t border-line pt-3">
                                <Credit />
                            </div>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
                <div className="ml-auto pr-3 lg:hidden">
                    <IconButton
                        icon={menuOpen ? X : Menu}
                        label={menuOpen ? t.close : t.menu}
                        aria-expanded={menuOpen}
                        onClick={() => setMenuOpen((open) => !open)}
                    />
                </div>
            </header>
            {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} />}
            <main id="content" className="relative min-h-0 flex-1 overflow-hidden">
                {children}
            </main>
        </div>
    );
}
