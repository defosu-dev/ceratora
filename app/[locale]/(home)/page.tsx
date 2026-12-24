import { Brackets, HudButton, Tag } from "@/components/hud";
import { Ruler } from "@/components/hud/ruler";
import { CODE_TOOLS } from "@/lib/code/tools";
import { formatBytes, formatChange, getChange } from "@/lib/files";
import { format, isLocale, type Locale, LOCALE_NAMES, LOCALES, type Text, translate } from "@/lib/i18n";
import { COMPARISON, FAQ, homeMessages } from "@/lib/i18n/home";
import { getPageMetadata, SITE_URL } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
    AppWindow,
    ArrowRight,
    ArrowUpRight,
    Check,
    ChevronDown,
    CloudOff,
    CodeXml,
    Cpu,
    Download,
    FolderOpen,
    ImageIcon,
    Laptop,
    Minus,
    RefreshCw,
    Upload,
    WifiOff,
    X,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CODE_ROWS, IMAGE_ROWS, type ToolRow } from "../_components/toolRows";
import { ChooseButton, DropFrame, DropPage, DropTitle, InstallButton, PasteButton, PasteCard } from "./_components/DropPage";

interface PageProps {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { locale } = await params;
    if (!isLocale(locale)) return {};
    const t = translate(homeMessages, locale);
    return getPageMetadata({ locale, path: "", title: t.metaTitle, description: t.metaDescription });
}

/** Sizes that Ceratora gave for the pictures in /home. */
const EXAMPLE = { name: "sunset.jpg", before: 88_006, after: 52_634 };
const BATCH = { count: 4, before: 742_025, after: 265_728 };
const STYLES = { before: 18017, after: 14514 };

const CONTENT = "mx-auto w-full max-w-310 px-4 lg:px-5";
const TITLE = "text-[1.75rem] leading-8 font-bold tracking-tight text-balance lg:text-[2.75rem] lg:leading-[3.125rem]";

function Eyebrow({ num, children, right }: { num: string; children: ReactNode; right?: string }) {
    return (
        <p className="label flex items-center gap-4 font-semibold">
            <span className="text-acc-tx">{num}</span>
            <span className="-ml-1.5">{children}</span>
            <i aria-hidden className="h-px flex-1 bg-line-2" />
            {right && <span className="hidden font-medium text-tx-3 sm:inline">{right}</span>}
        </p>
    );
}

function Section({ id, num, name, right, title, intro, children }: { id?: string; num: string; name: string; right?: string; title: string; intro: string; children: ReactNode }) {
    return (
        <section id={id} className={cn(CONTENT, "scroll-mt-4 pt-16 lg:pt-30")}>
            <Eyebrow num={num} right={right}>
                {name}
            </Eyebrow>
            <div className="mt-5 grid gap-x-16 gap-y-4 lg:mt-9 lg:grid-cols-2">
                <h2 className={TITLE}>{title}</h2>
                <p className="max-w-130 text-[0.9375rem] leading-6 text-tx-2 lg:pt-2 lg:text-[1.0625rem] lg:leading-[1.65rem]">{intro}</p>
            </div>
            {children}
        </section>
    );
}

/** A screenshot for each theme; hidden ones are never loaded. */
function Screenshot({ name, alt, locale, eager }: { name: string; alt: string; locale: Locale; eager?: boolean }) {
    return (["dark", "light"] as const).map((theme) => (
        <Image
            key={theme}
            src={`/home/${name}-${locale}-${theme}.webp`}
            alt={alt}
            width={1440}
            height={1000}
            unoptimized
            loading={eager ? "eager" : "lazy"}
            className={cn("h-auto w-full", theme === "dark" ? "hidden dark:block" : "dark:hidden")}
        />
    ));
}

function Shot({ children, chip, className }: { children: ReactNode; chip: ReactNode; className?: string }) {
    return (
        <div className={cn("relative self-start", className)}>
            <Brackets size={12} offset={9} className="text-tx-3" />
            <div className="overflow-hidden rounded-md border border-line-2 shadow-float">{children}</div>
            {chip}
        </div>
    );
}

function ResultChip({ label, before, after, className }: { label: string; before: number; after: number; className?: string }) {
    return (
        <div className={cn("absolute -bottom-7 flex items-end gap-6 rounded-md border border-line-2 bg-raise px-3.5 py-2 shadow-float", className)}>
            <div>
                <p className="label text-[0.5625rem] text-tx-3">{label}</p>
                <p className="font-mono text-xs font-medium whitespace-nowrap lg:text-[0.9375rem]">
                    {formatBytes(before)} → {formatBytes(after)}
                </p>
            </div>
            <Tag tone="ok">{formatChange(getChange(before, after))}</Tag>
        </div>
    );
}

function ToolRows({ rows, start, locale, more }: { rows: ToolRow[]; start: number; locale: Locale; more: { href: string; text: string } }) {
    const language = LOCALES.indexOf(locale);
    return (
        <div>
            <ul className="border-b border-line">
                {rows.map(({ path, icon: Icon, title, hint }, i) => (
                    <li key={title[1]} className="border-t border-line">
                        <Link href={`/${locale}${path}`} className="group flex min-h-14.5 items-center gap-4 py-2">
                            <span className="label w-4.5 text-[0.625rem] text-tx-3">{String(start + i).padStart(2, "0")}</span>
                            <Icon className="size-4.5 shrink-0 text-tx-2 group-hover:text-acc-tx" />
                            <span className="min-w-0 flex-1">
                                <h3 className="text-[0.9375rem] font-medium">{title[language]}</h3>
                                <span className="block text-xs text-tx-3">{hint[language]}</span>
                            </span>
                            <ArrowUpRight className="size-4 shrink-0 text-tx-3 group-hover:text-tx" />
                        </Link>
                    </li>
                ))}
            </ul>
            <Link href={more.href} className="label mt-5 ml-8.5 inline-flex items-center gap-2 py-1 font-semibold text-acc-tx hover:underline">
                {more.text}
                <ArrowRight className="size-3.5" />
            </Link>
        </div>
    );
}

function getSchema(locale: Locale) {
    const t = translate(homeMessages, locale);
    const language = LOCALES.indexOf(locale);
    const pick = (text: Text) => text[language];
    const url = `${SITE_URL}/${locale}`;
    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebApplication",
                name: "Ceratora",
                url,
                description: t.metaDescription,
                inLanguage: locale,
                applicationCategory: "UtilitiesApplication",
                operatingSystem: "Any",
                browserRequirements: "Requires JavaScript",
                offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
            },
            {
                "@type": "HowTo",
                name: t.howTitle,
                step: [
                    [t.step1, t.step1Hint],
                    [t.step2, t.step2Hint],
                    [t.step3, t.step3Hint],
                ].map(([name, text], i) => ({ "@type": "HowToStep", position: i + 1, name, text })),
            },
            {
                "@type": "FAQPage",
                mainEntity: FAQ.map(({ question, answer }) => ({
                    "@type": "Question",
                    name: pick(question),
                    acceptedAnswer: { "@type": "Answer", text: pick(answer) },
                })),
            },
        ],
    };
}

export default async function HomePage({ params }: PageProps) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    const t = translate(homeMessages, locale);
    const language = LOCALES.indexOf(locale);
    const images = `/${locale}/image-tools`;
    const code = `/${locale}/code-tools`;

    const facts = [
        [t.fact1, t.fact1Hint],
        [t.fact2, t.fact2Hint],
        [t.fact3, t.fact3Hint],
        [t.fact4, t.fact4Hint],
    ];
    const steps = [
        { icon: Upload, title: t.step1, hint: t.step1Hint },
        { icon: Cpu, title: t.step2, hint: t.step2Hint },
        { icon: Download, title: t.step3, hint: t.step3Hint },
    ];
    const benefits = [
        { icon: WifiOff, title: t.pwa1, hint: t.pwa1Hint },
        { icon: AppWindow, title: t.pwa2, hint: t.pwa2Hint },
        { icon: FolderOpen, title: t.pwa3, hint: t.pwa3Hint },
        { icon: RefreshCw, title: t.pwa4, hint: t.pwa4Hint },
    ];
    const footer = [
        { title: t.imageTools, links: IMAGE_ROWS.slice(0, 6).map((row) => [row.title[language], `/${locale}${row.path}`]) },
        { title: t.codeTools, links: CODE_ROWS.slice(0, 6).map((row) => [row.title[language], `/${locale}${row.path}`]) },
        {
            title: "Ceratora",
            links: [
                [t.how, "#how"],
                [t.install, "#install"],
                [t.faq, "#faq"],
                ...LOCALES.map((other) => [LOCALE_NAMES[other], `/${other}`]),
            ],
        },
    ];

    return (
        <DropPage>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(getSchema(locale)).replace(/</g, "\\u003c") }}
            />

            <section className={cn(CONTENT, "grid items-center gap-x-10 gap-y-9 pt-7 lg:grid-cols-[minmax(0,1fr)_36.25rem] lg:pt-14")}>
                <div>
                    <Tag dot className="h-auto min-h-5 whitespace-normal">
                        {t.badge}
                    </Tag>
                    <h1 className="mt-4 text-4xl leading-10 font-bold tracking-tighter text-balance lg:mt-6 lg:text-[3.5rem] lg:leading-15">{t.title}</h1>
                    <p className="mt-4 max-w-130 text-[0.9375rem] leading-6 text-tx-2 lg:mt-5 lg:text-[1.0625rem] lg:leading-[1.65rem]">{t.intro}</p>
                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                        <HudButton asChild kind="primary" size="lg" className="lg:h-11 lg:px-6">
                            <Link href={images}>
                                <ImageIcon className="size-4" />
                                {t.openImages}
                                <Brackets />
                            </Link>
                        </HudButton>
                        <HudButton asChild size="lg" className="lg:h-11 lg:px-6">
                            <Link href={code}>
                                <CodeXml className="size-4" />
                                {t.openCode}
                            </Link>
                        </HudButton>
                    </div>
                    <ul className="mt-9 grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-4">
                        {facts.map(([name, hint]) => (
                            <li key={name} className="border-l border-line-2 pl-3">
                                <p className="label text-[0.625rem] font-semibold">{name}</p>
                                <p className="text-[0.6875rem] text-tx-3">{hint}</p>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="stage rounded-lg border border-line-2 px-4 pt-9 pb-5 sm:pr-10 sm:pl-14 lg:pt-15">
                    <div className="relative">
                        <Ruler length={1920} size={480} />
                        <div className="hidden sm:block">
                            <Ruler length={1280} size={300} vertical />
                        </div>
                        <DropFrame className="flex flex-col items-center px-4 pt-7 pb-8 text-center">
                            <div className="flex items-center">
                                <Image src="/home/ocean.webp" alt="" width={112} height={76} unoptimized className="-mr-9 rounded-md border border-line-3" />
                                <Image src="/home/sunset.webp" alt="" width={148} height={100} unoptimized preload className="relative rounded-md border-[1.5px] border-tx shadow-float" />
                                <Image src="/home/bottle.webp" alt="" width={112} height={76} unoptimized className="-ml-9 rounded-md border border-line-3" />
                            </div>
                            <p className="mt-5 text-lg font-semibold text-balance lg:text-[1.375rem]">
                                <DropTitle>
                                    <span className="lg:hidden">{t.dropMobile}</span>
                                    <span className="hidden lg:inline">{t.drop}</span>
                                </DropTitle>
                            </p>
                            <p className="label mt-1.5 mb-4 text-[0.625rem] text-tx-3">{t.formats}</p>
                            <ChooseButton />
                        </DropFrame>
                    </div>
                    <div className="mt-5">
                        <PasteCard />
                    </div>
                    <div className="mt-5">
                        <p className="label text-[0.5625rem] text-tx-3">{t.example}</p>
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs">
                            <span className="text-tx-2">
                                {EXAMPLE.name} {formatBytes(EXAMPLE.before)}
                            </span>
                            <ArrowRight className="size-3.5 text-tx-3" />
                            <span className="font-medium">.webp {formatBytes(EXAMPLE.after)}</span>
                            <Tag tone="ok">{formatChange(getChange(EXAMPLE.before, EXAMPLE.after))}</Tag>
                        </p>
                    </div>
                </div>
            </section>

            <Section num="01" name={t.imageTools} right={t.imagesCount} title={t.imagesTitle} intro={t.imagesIntro}>
                <div className="mt-9 grid gap-x-15 gap-y-16 lg:mt-14 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                    <Shot chip={<ResultChip label={format(t.recipeChip, { n: BATCH.count })} before={BATCH.before} after={BATCH.after} className="right-2 lg:-right-10" />}>
                        <Screenshot name="images" alt={t.screenshotImages} locale={locale} />
                    </Shot>
                    <ToolRows rows={IMAGE_ROWS} start={1} locale={locale} more={{ href: images, text: t.openImages }} />
                </div>
            </Section>

            <Section num="02" name={t.codeTools} right={format(t.codeCount, { n: CODE_TOOLS.length })} title={t.codeTitle} intro={t.codeIntro}>
                <div className="mt-9 grid gap-x-15 gap-y-16 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
                    <Shot className="lg:order-2" chip={<ResultChip label="styles.css → min.css" before={STYLES.before} after={STYLES.after} className="left-2 lg:-left-10" />}>
                        <Screenshot name="code" alt={t.screenshotCode} locale={locale} />
                    </Shot>
                    <ToolRows rows={CODE_ROWS} start={IMAGE_ROWS.length + 1} locale={locale} more={{ href: code, text: t.allCode }} />
                </div>
            </Section>

            <Section id="how" num="03" name={t.how} right={t.howCount} title={t.howTitle} intro={t.howIntro}>
                <div className="mt-10 flex flex-col items-stretch gap-5 lg:mt-14 lg:flex-row lg:items-center lg:gap-2">
                    <div className="relative flex-1 rounded-md border border-dashed border-line-3 bg-panel/60 px-5 pt-9 pb-6 lg:px-10 lg:pt-10 lg:pb-9">
                        <Brackets size={12} offset={7} />
                        <p className="label absolute -top-2.5 left-5 flex items-center gap-2 bg-bg px-2 text-[0.625rem] font-semibold text-acc-tx">
                            <Laptop className="size-4" />
                            {t.device}
                        </p>
                        <ol className="grid gap-x-6 lg:grid-cols-3">
                            {steps.map(({ icon: Icon, title, hint }, i) => (
                                <li key={title} className="relative flex gap-4 pb-7 last:pb-0 lg:block lg:pb-0">
                                    {i < 2 && (
                                        <i
                                            aria-hidden
                                            className={cn(
                                                "absolute top-11 bottom-0 left-5.25 w-0.5 lg:top-[2.6rem] lg:right-0 lg:bottom-auto lg:left-13 lg:h-0.5 lg:w-auto",
                                                i === 0 ? "bg-acc" : "bg-line-3",
                                            )}
                                        />
                                    )}
                                    <span className="label mb-1 hidden text-[0.625rem] text-acc-tx lg:block">0{i + 1}</span>
                                    <span
                                        className={cn(
                                            "flex size-11 shrink-0 items-center justify-center rounded-full border-[1.5px]",
                                            i === 1 ? "border-acc bg-act text-act-ic" : i === 0 ? "border-acc bg-card" : "border-line-3 bg-card",
                                        )}
                                    >
                                        <Icon className="size-5" />
                                    </span>
                                    <span>
                                        <h3 className="text-[1.0625rem] font-semibold lg:mt-5">{title}</h3>
                                        <span className="block text-[0.8125rem] text-tx-3">{hint}</span>
                                    </span>
                                </li>
                            ))}
                        </ol>
                    </div>
                    <div aria-hidden className="relative hidden h-px w-19 bg-line-2 lg:block">
                        <span className="absolute top-1/2 left-1/2 flex size-6 -translate-1/2 items-center justify-center rounded-full border border-line-2 bg-bg text-err">
                            <X className="size-4" />
                        </span>
                    </div>
                    <div className="rounded-md border border-line-2 p-5 lg:w-60">
                        <CloudOff className="size-5.5 text-tx-3" />
                        <p className="label mt-3 font-semibold text-tx-3">{t.servers}</p>
                        <p className="mt-1.5 text-xs text-tx-3">{t.serversHint}</p>
                    </div>
                </div>
            </Section>

            <section id="install" className={cn(CONTENT, "scroll-mt-4 pt-16 lg:pt-30")}>
                <Eyebrow num="04" right={t.installCount}>
                    {t.install}
                </Eyebrow>
                <div className="mt-5 grid gap-x-20 gap-y-12 lg:mt-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
                    <div>
                        <h2 className={TITLE}>{t.installTitle}</h2>
                        <p className="mt-4 text-[0.9375rem] leading-6 text-tx-2 lg:text-base">{t.installIntro}</p>
                        <ul className="mt-7 border-b border-line">
                            {benefits.map(({ icon: Icon, title, hint }, i) => (
                                <li key={title} className="flex items-center gap-4 border-t border-line py-1.5">
                                    <span className="label w-4 text-[0.625rem] text-tx-3">0{i + 1}</span>
                                    <Icon className="size-4 shrink-0 text-tx-2" />
                                    <span>
                                        <h3 className="text-sm font-medium">{title}</h3>
                                        <span className="block text-xs text-tx-3">{hint}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
                            <InstallButton />
                            <p className="text-xs leading-4.5 text-tx-3">{t.installNote}</p>
                        </div>
                    </div>
                    <Shot
                        chip={
                            <div className="absolute -bottom-7 left-4 flex items-center gap-3 rounded-md border border-line-2 bg-raise px-3 py-2.5 shadow-float">
                                <span className="flex size-8 items-center justify-center rounded-sm bg-ok/14 text-ok">
                                    <WifiOff className="size-4" />
                                </span>
                                <span>
                                    <span className="label block text-[0.5625rem] text-ok">{t.fact4}</span>
                                    <span className="block text-sm font-medium">{t.offlineChip}</span>
                                </span>
                            </div>
                        }
                    >
                        <div aria-hidden className="flex h-7.5 items-center gap-1.5 border-b border-line-2 bg-card px-3">
                            {[0, 1, 2].map((dot) => (
                                <i key={dot} className="size-2 rounded-full bg-line-3" />
                            ))}
                            <span className="mx-auto pr-9 text-xs font-medium text-tx-2">Ceratora</span>
                        </div>
                        <Screenshot name="app" alt={t.screenshotImages} locale={locale} />
                    </Shot>
                </div>
            </section>

            <Section num="05" name={t.compare} right={t.compareCount} title={t.compareTitle} intro={t.compareIntro}>
                <div className="mt-9 overflow-x-auto rounded-md border border-line-2 lg:mt-12">
                    <table className="w-full table-fixed text-left text-sm">
                        <thead>
                            <tr className="h-13">
                                <th className="label w-[36%] px-2.5 text-[0.625rem] font-semibold text-tx-3 sm:px-5">{t.feature}</th>
                                <th className="relative w-[36%] bg-card px-2.5 font-bold sm:px-5">
                                    <span className="flex items-center gap-1.5 sm:gap-2.5">
                                        <Image src="/logo.svg" alt="" width={24} height={24} unoptimized className="rounded-sm" />
                                        Ceratora
                                    </span>
                                </th>
                                <th className="label px-2.5 text-[0.625rem] font-semibold text-tx-3 sm:px-5">{t.server}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {COMPARISON.map(([feature, own, other]) => (
                                <tr key={feature[1]} className="h-13 border-t border-line">
                                    <th className="px-2.5 py-2 text-xs font-medium sm:px-5 sm:text-sm">{feature[language]}</th>
                                    <td className="bg-card px-2.5 py-2 text-xs font-medium sm:px-5 sm:text-sm">
                                        <span className="flex items-center gap-1.5 sm:gap-2.5">
                                            <Check className="size-4 shrink-0 text-ok" strokeWidth={2.5} />
                                            {own[language]}
                                        </span>
                                    </td>
                                    <td className="px-2.5 py-2 text-xs text-tx-3 sm:px-5 sm:text-[0.8125rem]">
                                        <span className="flex items-center gap-1.5 sm:gap-2.5">
                                            <Minus className="hidden size-4 shrink-0 sm:block" />
                                            {other[language]}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Section>

            <section id="faq" className={cn(CONTENT, "scroll-mt-4 pt-16 lg:pt-30")}>
                <Eyebrow num="06" right={format(t.faqCount, { n: FAQ.length })}>
                    {t.faq}
                </Eyebrow>
                <div className="mt-5 grid gap-x-20 gap-y-6 lg:mt-9 lg:grid-cols-[25rem_minmax(0,1fr)]">
                    <div>
                        <h2 className={TITLE}>{t.faqTitle}</h2>
                        <p className="mt-4 text-[0.9375rem] text-tx-2 lg:text-base">{t.faqIntro}</p>
                    </div>
                    <div>
                        {FAQ.map(({ question, answer }, i) => (
                            <details
                                key={question[1]}
                                name="faq"
                                open={i === 0}
                                className="group border-t border-line open:my-2 open:rounded-md open:border open:border-acc/50 open:bg-card first:open:mt-0"
                            >
                                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 px-3.5 py-3 lg:px-5 [&::-webkit-details-marker]:hidden">
                                    <span className="label w-5 shrink-0 text-[0.625rem] text-tx-3 group-open:text-acc-tx">0{i + 1}</span>
                                    <h3 className="flex-1 text-[0.9375rem] font-medium lg:text-base">{question[language]}</h3>
                                    <ChevronDown className="size-4.5 shrink-0 text-tx-2 transition-transform group-open:rotate-180" />
                                </summary>
                                <p className="px-3.5 pb-5 text-sm leading-5.5 text-tx-2 lg:pr-16 lg:pl-14">{answer[language]}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            <section className={cn(CONTENT, "pt-16 lg:pt-30")}>
                <div className="stage rounded-lg border border-line-2 p-4 lg:p-8">
                    <DropFrame className="flex flex-col items-center px-5 py-9 text-center">
                        <p className="label font-semibold text-acc-tx">{t.ctaHint}</p>
                        <h2 className="mt-2 text-[1.625rem] leading-8 font-bold tracking-tight text-balance lg:text-5xl lg:leading-14">{t.ctaTitle}</h2>
                        <p className="mt-2 text-[0.9375rem] text-tx-2 lg:text-[1.0625rem]">{t.ctaIntro}</p>
                        <div className="mt-6 flex w-full flex-col justify-center gap-3 sm:flex-row">
                            <HudButton asChild kind="primary" size="lg" className="sm:min-w-50">
                                <Link href={images}>
                                    <ImageIcon className="size-4" />
                                    {t.openImages}
                                    <Brackets />
                                </Link>
                            </HudButton>
                            <PasteButton />
                        </div>
                    </DropFrame>
                </div>
            </section>

            <footer className="mt-16 border-t border-line lg:mt-20">
                <div className={cn(CONTENT, "grid gap-x-10 gap-y-9 py-10 lg:grid-cols-[2fr_1fr_1fr_0.7fr] lg:py-12")}>
                    <div>
                        <p className="flex items-center gap-2.5 text-[1.0625rem] font-semibold tracking-tight">
                            <Image src="/logo.svg" alt="" width={32} height={32} unoptimized className="rounded-md" />
                            Ceratora
                        </p>
                        <p className="mt-4 max-w-70 text-[0.8125rem] leading-5 text-tx-3">{t.footer}</p>
                    </div>
                    {footer.map(({ title, links }) => (
                        <nav key={title} aria-label={title}>
                            <p className="label mb-3 text-[0.625rem] font-semibold">{title}</p>
                            <ul>
                                {links.map(([name, href]) => (
                                    <li key={name}>
                                        <Link href={href} prefetch={false} className="block py-1 text-[0.8125rem] text-tx-2 hover:text-tx">
                                            {name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ))}
                </div>
                <div className={cn(CONTENT, "label flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-line py-6 text-[0.625rem] text-tx-3")}>
                    <p>© 2026 Ceratora</p>
                    <p>{t.footerNote}</p>
                </div>
            </footer>
        </DropPage>
    );
}
