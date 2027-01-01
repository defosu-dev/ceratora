import { GlazeEdge, WheelRings } from "@/components/decor/glaze";
import { Kiln, Pot } from "@/components/decor/pot";
import { Brackets, Tag } from "@/components/hud";
import { formatColor, getShades, parseColor } from "@/lib/code/color";
import { fixJson, parseJson, printJson } from "@/lib/code/json";
import { decodeJwt } from "@/lib/code/jwt";
import { formatSql } from "@/lib/code/sql";
import { CODE_TOOLS } from "@/lib/code/tools";
import { format, isLocale, type Locale, LOCALE_NAMES, LOCALES, type Text, translate } from "@/lib/i18n";
import { COMPARISON, FAQ, homeMessages } from "@/lib/i18n/home";
import { getPageMetadata, SITE_URL } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
    AppWindow,
    ArrowRight,
    Check,
    ChevronDown,
    CloudOff,
    Cpu,
    Download,
    FileArchive,
    FolderOpen,
    ImageIcon,
    Laptop,
    Minus,
    RefreshCw,
    Upload,
    UserRoundX,
    WifiOff,
    X,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { ToolSearch } from "../_components/ToolSearch";
import { CODE_ROWS, IMAGE_ROWS } from "../_components/toolRows";
import { Compare } from "./_components/Compare";
import { ChooseButton, DropFrame, DropPage, DropTitle, InstallButton, PasteButton, PasteCard, SampleButton } from "./_components/DropPage";
import { HeatGauge } from "./_components/HeatGauge";
import { Live } from "./_components/Live";
import { PasteDemo, type PasteExample } from "./_components/PasteDemo";
import { ToolBento } from "./_components/ToolBento";

interface PageProps {
    params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { locale } = await params;
    if (!isLocale(locale)) return {};
    const t = translate(homeMessages, locale);
    return getPageMetadata({ locale, path: "", title: t.metaTitle, description: t.metaDescription });
}

/** Sparks over the kiln: left %, drift, delay, size. */
const EMBERS = [
    [18, 1.5, 0, 3],
    [27, -1, 1.7, 2],
    [44, 2, 3.1, 2],
    [58, -1.5, 0.9, 3],
    [71, 1, 2.4, 2],
    [83, -2, 3.8, 3],
];

/** The glaze of the vase, run over the edge of the first screen. */
const DRIPS = [
    { x: 7, width: 9, length: 46, wide: true },
    { x: 9.4, width: 15, length: 92, wide: true },
    { x: 12.2, width: 7, length: 34, wide: true },
    { x: 66, width: 8, length: 40 },
    { x: 69.6, width: 13, length: 74, wide: true },
    { x: 74, width: 21, length: 128 },
    { x: 78.4, width: 10, length: 58, wide: true },
    { x: 84, width: 15, length: 88 },
    { x: 87, width: 7, length: 36, wide: true },
    { x: 95.5, width: 11, length: 60 },
];

const CONTENT = "mx-auto w-full max-w-310 px-4 lg:px-5";
const TITLE = "text-[1.75rem] leading-8 font-bold tracking-tight text-balance lg:text-[2.75rem] lg:leading-[3.125rem]";

function Eyebrow({ children, right }: { children: ReactNode; right?: string }) {
    return (
        <p className="label reveal flex items-center gap-4 font-semibold">
            <span className="flex items-center gap-2.5">
                <i aria-hidden className="size-1.5 bg-acc" />
                {children}
            </span>
            <i aria-hidden className="h-px flex-1 bg-line-2" />
            {right && <span className="hidden font-medium text-tx-3 sm:inline">{right}</span>}
        </p>
    );
}

function Section({ id, name, right, title, intro, extra, className, children }: { id?: string; name: string; right?: string; title: string; intro: string; extra?: ReactNode; className?: string; children: ReactNode }) {
    return (
        <section id={id} className={cn(CONTENT, "scroll-mt-4 pt-20 lg:pt-32", className)}>
            <Eyebrow right={right}>{name}</Eyebrow>
            <div className="reveal relative z-20 mt-5 grid gap-x-16 gap-y-4 lg:mt-9 lg:grid-cols-2">
                <h2 className={TITLE}>{title}</h2>
                <div className="max-w-130">
                    <p className="text-[0.9375rem] leading-6 text-tx-2 lg:pt-2 lg:text-[1.0625rem] lg:leading-[1.65rem]">{intro}</p>
                    {extra}
                </div>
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
        <div className={cn("reveal relative self-start", className)}>
            <Brackets size={12} offset={9} className="text-tx-3" />
            <div className="overflow-hidden rounded-md border border-line-2 shadow-float">{children}</div>
            {chip}
        </div>
    );
}

const TOKEN =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MTgyIiwibmFtZSI6Ik1pcmEgSy4iLCJyb2xlIjoiZWRpdG9yIiwiaWF0IjoxNzk4Nzk2NDAwLCJleHAiOjE3OTg4ODI4MDB9.p0ttEryW1th0utAServerJ9kq3v7mZr2sXc4Lh8TnA";

/** Made while building the page, by the same code the tools use. */
async function getExamples(locale: Locale): Promise<PasteExample[]> {
    const t = translate(homeMessages, locale);
    const json = "{'id': 4182, \"glaze\": \"ember\",\n \"kiln\": {\"celsius\": 1240, \"hours\": 9},\n \"colors\": [\"#ff5b1f\", \"#1c1917\",]}";
    const sql = "select g.name, count(*) as pots from pots p join glazes g on g.id = p.glaze_id where p.fired_at > '2026-01-01' group by g.name order by pots desc limit 5";
    const color = parseColor("#ff5b1f")!;
    const jwt = decodeJwt(TOKEN);
    return [
        {
            tool: "json",
            source: json,
            result: printJson(parseJson(fixJson(json)).node!, { indent: "  ", sortKeys: false, shortArrays: true }),
            language: "json",
            note: t.jsonNote,
        },
        { tool: "jwt", source: TOKEN, result: typeof jwt === "object" ? JSON.stringify(jwt.payload, null, 2) : "", language: "json", note: t.jwtNote },
        {
            tool: "sql",
            source: sql,
            result: await formatSql(sql, { dialect: "postgresql", keywords: "upper", tabWidth: 2, useTabs: false }),
            language: "sql",
            note: t.sqlNote,
        },
        {
            tool: "color",
            source: "#ff5b1f",
            result: Object.values(formatColor(color)).join("\n"),
            language: null,
            note: t.colorNote,
            swatches: getShades(color).map(({ hex }) => hex),
        },
    ];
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
        { icon: Laptop, name: t.fact1, hint: t.fact1Hint },
        { icon: UserRoundX, name: t.fact2, hint: t.fact2Hint },
        { icon: FileArchive, name: t.fact3, hint: t.fact3Hint },
        { icon: WifiOff, name: t.fact4, hint: t.fact4Hint },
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
        { title: t.imageTools, links: IMAGE_ROWS.map((row) => [row.title[language], `/${locale}${row.path}`]) },
        { title: t.codeTools, links: [...CODE_ROWS.slice(0, 6).map((row) => [row.title[language], `/${locale}${row.path}`]), [format(t.allTools, { n: CODE_TOOLS.length }), code]] },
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

            <HeatGauge />

            <section className="dark relative overflow-clip border-b border-line bg-bg text-tx">
                <div className={cn(CONTENT, "relative z-10 grid pt-8 lg:pointer-events-none lg:min-h-[min(46rem,calc(100dvh-8rem))] lg:grid-cols-[minmax(0,35rem)_1fr] lg:items-center lg:py-12")}>
                    <div className="contents lg:pointer-events-auto lg:block">
                        <div>
                            <Tag dot className="h-auto min-h-5 animate-rise whitespace-normal">
                                {t.badge}
                            </Tag>
                            <h1 className="mt-4 animate-rise text-4xl leading-10 font-bold tracking-tighter text-balance [animation-delay:80ms] lg:mt-6 lg:text-[3.5rem] lg:leading-15">
                                {t.title}
                            </h1>
                            <p className="mt-4 max-w-120 animate-rise text-[0.9375rem] leading-6 text-tx-2 [animation-delay:160ms] lg:mt-5 lg:text-[1.0625rem] lg:leading-[1.65rem]">
                                {t.intro}
                            </p>
                        </div>
                        <div className="relative z-10 order-3 -mt-10 mb-9 animate-rise [animation-delay:240ms] lg:mt-8 lg:mb-0">
                            <DropFrame className="flex flex-col gap-4 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:p-5">
                                <span className="min-w-0 flex-1">
                                    <span className="block text-lg leading-6 font-semibold text-balance">
                                        <DropTitle>
                                            <span className="lg:hidden">{t.dropMobile}</span>
                                            <span className="hidden lg:inline">{t.drop}</span>
                                        </DropTitle>
                                    </span>
                                    <span className="label mt-1.5 block text-[0.625rem] text-tx-3">{t.formats}</span>
                                </span>
                                <ChooseButton />
                            </DropFrame>
                            <div className="mt-4">
                                <PasteCard />
                            </div>
                            <p className="mt-5 flex flex-wrap gap-x-7 gap-y-2">
                                <SampleButton />
                                {[
                                    [images, t.openImages],
                                    [code, t.openCode],
                                ].map(([href, name]) => (
                                    <Link key={href} href={href} className="label group inline-flex items-center gap-2 py-1 font-semibold text-tx-2 transition-colors hover:text-acc-tx">
                                        {name}
                                        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                                    </Link>
                                ))}
                            </p>
                        </div>
                    </div>
                    <div className="relative order-2 -mx-4 mt-7 h-84 sm:h-110 lg:hidden">
                        <Compare className="absolute inset-0" photoClassName="[mask-image:linear-gradient(transparent,#000_12%,#000_82%,transparent)]" />
                    </div>
                </div>
                <Compare
                    className="absolute inset-y-0 right-0 hidden w-[66%] animate-fade lg:block"
                    photoClassName="[mask-image:linear-gradient(90deg,transparent,#000_34%)]"
                />
            </section>
            <div className="dark bg-bg text-tx">
                <ul className={cn(CONTENT, "grid grid-cols-2 gap-x-3 gap-y-5 py-6 lg:grid-cols-4")}>
                    {facts.map(({ icon: Icon, name, hint }) => (
                        <li key={name} className="flex gap-3">
                            <Icon className="mt-0.5 size-4 shrink-0 text-acc-tx" />
                            <span>
                                <span className="label block font-semibold">{name}</span>
                                <span className="block text-xs text-tx-3">{hint}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
            <GlazeEdge drips={DRIPS} />

            <Section id="images" className="pt-32 lg:pt-44" name={t.imageTools} right={t.imagesCount} title={t.imagesTitle} intro={t.imagesIntro}>
                <ToolBento locale={locale} />
            </Section>

            <div className="dark relative mt-20 overflow-clip border-y border-line bg-stage text-tx lg:mt-32">
                <Live aria-hidden className="absolute -top-72 -right-64 size-150 [mask-image:linear-gradient(to_bottom_left,#000_35%,transparent_68%)] lg:-top-96 lg:-right-64 lg:size-220">
                    <WheelRings className="inset-0 size-full text-line-2" />
                </Live>
                <Section
                    id="code"
                    className="relative pb-20 lg:pb-32"
                    name={t.codeTools}
                    right={format(t.codeCount, { n: CODE_TOOLS.length })}
                    title={t.codeTitle}
                    intro={t.codeIntro}
                    extra={<ToolSearch shortcut withImages placeholder={t.searchTools} className="mt-5 [&_input]:text-base lg:[&_input]:text-sm [&_label]:h-11" />}
                >
                    <PasteDemo examples={await getExamples(locale)} />
                    <ul className="mt-3 grid grid-cols-2 gap-px overflow-clip rounded-md border border-line-2 bg-line-2 sm:grid-cols-3 lg:grid-cols-5">
                        {CODE_TOOLS.map(({ id, icon: Icon, name, summary }) => (
                            <li key={id} className="max-sm:last:col-span-2">
                                <Link href={`${code}/${id}`} className="group relative flex h-full items-center gap-3 bg-card px-3.5 py-3 transition-colors after:absolute after:inset-x-0 after:top-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-acc after:transition-transform after:duration-240 hover:bg-raise hover:after:scale-x-100 sm:flex-col sm:items-start sm:p-4">
                                    <Icon className="size-4.5 shrink-0 text-tx-2 transition-[color,translate] duration-240 group-hover:-translate-y-0.5 group-hover:text-acc-tx" />
                                    <span>
                                        <h3 className="text-sm font-semibold">{name[language]}</h3>
                                        <span className="mt-0.5 hidden text-xs leading-4 text-tx-3 sm:block">{summary[language]}</span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </Section>
            </div>

            <Section id="how" name={t.how} right={t.howCount} title={t.howTitle} intro={t.howIntro}>
                <div className="mt-10 flex flex-col items-stretch gap-5 lg:mt-14 lg:flex-row lg:items-center lg:gap-2">
                    <Live className="reveal relative flex-1 rounded-md border border-dashed border-line-3 bg-panel/60 px-5 pt-9 pb-6 lg:px-10 lg:pt-12 lg:pb-10">
                        <Brackets size={12} offset={7} />
                        <p className="label absolute -top-2.5 left-5 flex items-center gap-2 bg-bg px-2 text-[0.625rem] font-semibold text-acc-tx">
                            <Laptop className="size-4" />
                            {t.device}
                        </p>
                        <div className="relative">
                            <div
                                aria-hidden
                                className="demo absolute top-54 left-7 hidden h-0.5 w-[calc((100%+1.5rem)*2/3)] animate-[packet_5s] bg-line-3 opacity-100! lg:block"
                                style={{ "--split": 100 } as CSSProperties}
                            >
                                <i className="absolute inset-y-0 left-0 w-[calc(var(--split)*1%)] bg-acc" />
                                <i className="absolute top-1/2 left-[calc(var(--split)*1%)] size-3 -translate-1/2 rotate-45 bg-acc shadow-[0_0_16px_4px_rgb(255_91_31/0.5)]" />
                            </div>
                            <ol className="grid gap-x-6 lg:grid-cols-3">
                                {steps.map(({ icon: Icon, title, hint }, i) => (
                                    <li key={title} className="relative flex gap-4 pb-7 last:pb-0 lg:block lg:pb-0">
                                        {/* Clay, fire, a finished vase: the same three steps. */}
                                        <span className="order-last ml-auto flex h-20 shrink-0 items-end lg:mb-7 lg:ml-0 lg:h-40">
                                            {i === 0 && <Pot look="raw" className="h-18 w-auto lg:-ml-3 lg:h-34" />}
                                            {i === 1 && <Kiln className="h-full w-auto" />}
                                            {i === 2 && <Pot glaze={1} className="h-18 w-auto lg:-ml-3 lg:h-34" />}
                                        </span>
                                        {i < 2 && <i aria-hidden className="absolute top-14 bottom-0 left-6.75 w-0.5 bg-acc lg:hidden" />}
                                        <span
                                            className={cn(
                                                "relative flex size-14 shrink-0 items-center justify-center rounded-full border-[1.5px] border-acc",
                                                i === 1 ? "bg-act text-act-ic" : "bg-card",
                                            )}
                                        >
                                            <Icon className="size-6" />
                                        </span>
                                        <span className="pt-1 lg:pt-0">
                                            <h3 className="text-[1.0625rem] font-semibold lg:mt-5">{title}</h3>
                                            <span className="block text-[0.8125rem] text-tx-3">{hint}</span>
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </Live>
                    <div aria-hidden className="relative hidden h-px w-19 bg-line-2 lg:block">
                        <span className="absolute top-1/2 left-1/2 flex size-7 -translate-1/2 items-center justify-center rounded-full border border-line-2 bg-bg text-err">
                            <X className="size-4" />
                        </span>
                    </div>
                    <div className="reveal rounded-md border border-line-2 p-5 lg:w-60">
                        <CloudOff className="size-5.5 text-tx-3" />
                        <p className="label mt-3 font-semibold text-tx-3">{t.servers}</p>
                        <p className="mt-1.5 text-xs text-tx-3">{t.serversHint}</p>
                    </div>
                </div>
                <div className="reveal mt-5 flex flex-col gap-x-8 gap-y-4 rounded-md border border-line-2 bg-card px-5 py-4 lg:flex-row lg:items-center lg:px-6">
                    <h3 className="text-[0.9375rem] font-semibold lg:shrink-0">{t.checkTitle}</h3>
                    <ol className="grid flex-1 gap-x-6 gap-y-3 text-[0.8125rem] text-tx-2 sm:grid-cols-3">
                        {[
                            [ImageIcon, t.check1] as const,
                            [WifiOff, t.check2] as const,
                            [Check, t.check3] as const,
                        ].map(([Icon, text]) => (
                            <li key={text} className="flex items-center gap-3">
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-raise text-acc-tx">
                                    <Icon className="size-4" />
                                </span>
                                {text}
                            </li>
                        ))}
                    </ol>
                </div>
            </Section>

            <section id="install" className={cn(CONTENT, "scroll-mt-4 pt-20 lg:pt-32")}>
                <Eyebrow right={t.installCount}>
                    {t.install}
                </Eyebrow>
                <div className="mt-5 grid gap-x-20 gap-y-12 lg:mt-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
                    <div className="reveal">
                        <h2 className={TITLE}>{t.installTitle}</h2>
                        <p className="mt-4 text-[0.9375rem] leading-6 text-tx-2 lg:text-base">{t.installIntro}</p>
                        <ul className="mt-7 border-b border-line">
                            {benefits.map(({ icon: Icon, title, hint }) => (
                                <li key={title} className="flex items-center gap-4 border-t border-line py-2.5">
                                    <Icon className="size-4.5 shrink-0 text-acc-tx" />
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

            <Section name={t.compare} right={t.compareCount} title={t.compareTitle} intro={t.compareIntro}>
                <div className="reveal relative mt-9 rounded-md border border-line-2 lg:mt-12">
                    <span aria-hidden className="pointer-events-none absolute -inset-y-px left-[36%] z-10 w-[36%] border-x border-t-2 border-b border-x-acc/50 border-t-acc border-b-acc/50 shadow-[0_12px_40px_-12px_rgb(255_91_31/0.25)]" />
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

            <section id="faq" className={cn(CONTENT, "scroll-mt-4 pt-20 lg:pt-32")}>
                <Eyebrow right={format(t.faqCount, { n: FAQ.length })}>
                    {t.faq}
                </Eyebrow>
                <div className="mt-5 grid gap-x-20 gap-y-6 lg:mt-9 lg:grid-cols-[25rem_minmax(0,1fr)]">
                    <div className="self-start lg:sticky lg:top-12">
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
                                    <h3 className="flex-1 text-[0.9375rem] font-medium lg:text-base">{question[language]}</h3>
                                    <ChevronDown className="size-4.5 shrink-0 text-tx-2 transition-transform group-open:rotate-180" />
                                </summary>
                                <p className="px-3.5 pb-5 text-sm leading-5.5 text-tx-2 lg:pr-16 lg:pl-5">{answer[language]}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            <section className="dark relative mt-20 overflow-clip border-y border-line bg-[#0b0c0e] text-tx lg:mt-32">
                <Image src="/home/kiln.webp" alt="" width={2240} height={960} unoptimized loading="lazy" className="parallax absolute inset-0 size-full object-cover object-[9%_50%] sm:object-center" />
                <Live aria-hidden className="absolute inset-0">
                    {EMBERS.map(([left, drift, delay, size]) => (
                        <i
                            key={left}
                            className="absolute bottom-[12%] animate-[ember_5s_ease-out_infinite_backwards] rounded-full bg-[#ff8a4a] [[data-live=false]_&]:hidden"
                            style={{ left: `${left}%`, width: size, height: size, animationDelay: `${delay}s`, "--drift": `${drift}rem` } as CSSProperties}
                        />
                    ))}
                </Live>
                <div className={cn(CONTENT, "relative py-18 lg:py-36")}>
                    <DropFrame className="reveal mx-auto flex max-w-150 flex-col items-center px-5 py-9 text-center backdrop-blur-sm">
                        <h2 className="text-[1.625rem] leading-8 font-bold tracking-tight text-balance lg:text-[2.5rem] lg:leading-11">{t.ctaTitle}</h2>
                        <p className="mt-3 text-[0.9375rem] text-tx-2 lg:text-[1.0625rem]">{t.ctaIntro}</p>
                        <div className="mt-6 flex w-full flex-col justify-center gap-3 sm:flex-row">
                            <ChooseButton />
                            <PasteButton />
                        </div>
                        <p className="label mt-5 hidden text-[0.625rem] text-tx-3 lg:block">{t.ctaHint}</p>
                    </DropFrame>
                </div>
            </section>

            <footer>
                <div className={cn(CONTENT, "grid grid-cols-2 gap-x-6 gap-y-9 py-10 lg:gap-x-10 lg:grid-cols-[2fr_1fr_1fr_0.7fr] lg:py-12")}>
                    <div className="max-lg:col-span-2">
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
                                        <Link href={href} prefetch={false} className="block py-1 text-[0.8125rem] text-tx-2 transition-colors hover:text-acc-tx">
                                            {name}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ))}
                </div>
                <div className={cn(CONTENT, "label flex flex-wrap justify-between gap-x-6 gap-y-1 border-t border-line py-6 text-[0.625rem] text-tx-3")}>
                    <p>© 2027 Ceratora</p>
                    <p className="normal-case">{t.photoCredit}</p>
                    <p>{t.footerNote}</p>
                </div>
            </footer>
        </DropPage>
    );
}
