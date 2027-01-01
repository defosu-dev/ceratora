import { IMAGE_ROWS, type ToolRow } from "@/app/[locale]/_components/toolRows";
import { Brackets, Tag } from "@/components/hud";
import { formatBytes, formatChange, getChange } from "@/lib/files";
import { format, type Locale, LOCALES, plural, translate, type Translated } from "@/lib/i18n";
import { homeMessages } from "@/lib/i18n/home";
import { photoMessages } from "@/lib/i18n/photos";
import { getAlt } from "@/lib/site";
import { cn } from "@/lib/utils";
import { ArrowRight, ArrowUpRight, Repeat } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Live } from "./Live";
import { BATCH, BATCH_AFTER, BATCH_BEFORE } from "./samples";

const [CONVERT, COMPRESS, RESIZE, RENAME, CORNERS, BACKGROUND, DRAW] = IMAGE_ROWS;
const NAMES = ["IMG_4821.jpg", "IMG_4822.jpg", "DSC_0097.png"];
const FILL = "absolute inset-0 size-full object-cover";

function Tile({ row, locale, className, children }: { row: ToolRow; locale: Locale; className?: string; children: ReactNode }) {
    const language = LOCALES.indexOf(locale);
    const Icon = row.icon;
    return (
        <li className={cn("reveal", className)}>
            <Link
                href={`/${locale}${row.path}`}
                className="group relative flex h-full flex-col rounded-md border border-line-2 bg-card transition-[border-color,translate] duration-240 ease-out hover:-translate-y-0.5 hover:border-acc/60"
            >
                <Live aria-hidden className="relative min-h-0 flex-1 overflow-hidden rounded-t-[3px] border-b border-line">
                    {children}
                </Live>
                <Brackets size={11} offset={4} className="opacity-0 transition-opacity duration-240 group-hover:opacity-100 group-focus-visible:opacity-100" />
                <span className="flex items-center gap-3.5 px-4 py-3.5">
                    <Icon className="size-4.5 shrink-0 text-acc-tx" />
                    <span className="min-w-0 flex-1">
                        <h3 className="text-[0.9375rem] leading-5 font-semibold">{row.title[language]}</h3>
                        <span className="block text-xs leading-4.5 text-tx-3">{row.hint[language]}</span>
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-tx-3 transition-transform duration-240 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-acc-tx" />
                </span>
            </Link>
        </li>
    );
}

type Photos = Translated<typeof photoMessages>;

function BackgroundDemo({ photos }: { photos: Photos }) {
    return (
        <div className="checker absolute inset-0">
            <Image src="/home/cutout.webp" alt={getAlt(photos.cutout)} width={900} height={1126} unoptimized className={cn(FILL, "object-[50%_70%]")} />
            {/* Goes on without a break: stopping it midway would be a jump. */}
            <div className="demo demo-loop absolute inset-0 animate-[peel_9s] overflow-hidden will-change-transform [mask-image:linear-gradient(90deg,#000_88%,transparent)] [transform:translateX(-50%)]">
                <div className="demo demo-loop absolute inset-0 animate-[peel-back_9s] will-change-transform [transform:translateX(50%)]">
                    <Image src="/home/product.webp" alt={getAlt(photos.product)} width={1200} height={1502} unoptimized className={cn(FILL, "object-[50%_70%]")} />
                </div>
            </div>
        </div>
    );
}

function CompressDemo({ locale, photos }: { locale: Locale; photos: Photos }) {
    const t = translate(homeMessages, locale);
    return (
        <div className="flex h-full flex-col justify-between gap-4 p-4 sm:p-6">
            <ul className="flex flex-1 flex-col justify-around gap-3">
                {BATCH.map(({ name, before, after }, i) => {
                    const delay = { animationDelay: `${300 + i * 180}ms` };
                    return (
                        <li key={name} className="flex items-center gap-3.5">
                            <Image src={`/home/${name}.webp`} alt={getAlt(photos[name])} width={80} height={80} unoptimized loading="lazy" className="size-11 shrink-0 rounded-sm object-cover sm:size-13" />
                            <span className="min-w-0 flex-1 font-mono text-xs">
                                <span className="flex items-baseline justify-between gap-3">
                                    <span className="truncate">{name}.jpg</span>
                                    <span className="shrink-0 text-tx-3">
                                        {formatBytes(before, locale)} → <b className="font-semibold text-tx">{formatBytes(after, locale)}</b>
                                    </span>
                                </span>
                                <span className="mt-2 block h-1.5 bg-line-2">
                                    <i
                                        className="demo block h-full origin-left animate-[shrink_1.4s] bg-acc [animation-iteration-count:1]!"
                                        style={{ ...delay, transform: `scaleX(${after / before})` }}
                                    />
                                </span>
                            </span>
                        </li>
                    );
                })}
            </ul>
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-t border-line pt-4">
                <span>
                    <span className="label block text-[0.625rem] text-tx-3">{format(t.batchNote, { files: plural(locale, BATCH.length, t.photos) })}</span>
                    <span className="mt-1 block text-xl font-bold tracking-tight sm:text-3xl">
                        {formatBytes(BATCH_BEFORE, locale)} <span className="text-tx-3">→</span> {formatBytes(BATCH_AFTER, locale)}
                    </span>
                </span>
                <Tag tone="ok" className="h-7 px-3 text-xs">
                    {formatChange(getChange(BATCH_BEFORE, BATCH_AFTER))}
                </Tag>
            </div>
        </div>
    );
}

function Roll({ words, className }: { words: string[]; className?: string }) {
    return (
        <span className={cn("block h-[1.2em] overflow-hidden leading-[1.2]", className)}>
            <span className="demo block animate-[roll_9s]">
                {words.map((word, i) => (
                    <span key={i} className="block h-[1.2em]">
                        {word}
                    </span>
                ))}
            </span>
        </span>
    );
}

function ConvertDemo() {
    return (
        <div className="stage flex h-full items-center justify-center gap-4 font-mono text-[2rem] font-semibold tracking-tighter xl:gap-5 xl:text-[2.5rem]">
            <Roll words={["JPG", "PNG", "SVG", "AVIF", "GIF", "JPG"]} className="w-[2.6em] text-right text-tx-3" />
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-act text-act-ic transition-transform duration-500 ease-out group-hover:rotate-180">
                <Repeat className="size-5" />
            </span>
            <Roll words={["WebP", "WebP", "PNG", "JPG", "WebP", "WebP"]} className="w-[2.6em]" />
        </div>
    );
}

const RATIOS = [
    ["16:9", "crop-wide"],
    ["1:1", "crop-square"],
    ["9:16", "crop-tall"],
];

function ResizeDemo({ photos }: { photos: Photos }) {
    return (
        <>
            <Image src="/home/street.webp" alt={getAlt(photos.street)} width={1200} height={800} unoptimized loading="lazy" className={FILL} />
            <span
                className="demo absolute animate-[crop_8s] shadow-[0_0_0_60rem_rgb(8_9_10/0.68)]"
                style={{ "--wide": "15% 8% 15% 8%", "--square": "10% 24% 10% 24%", "--tall": "6% 35% 6% 35%", inset: "15% 8% 15% 8%" } as CSSProperties}
            >
                <Brackets size={14} offset={2} />
                <span className="absolute inset-0 border border-white/40 bg-[linear-gradient(90deg,transparent_33.1%,rgb(255_255_255/0.28)_33.1%_33.5%,transparent_33.5%_66.5%,rgb(255_255_255/0.28)_66.5%_66.9%,transparent_66.9%)]" />
                <span className="label absolute bottom-2 left-2 grid h-5 bg-[#0f1011] px-1.5 leading-5 text-[#ecedee]">
                    {RATIOS.map(([name, animation], i) => (
                        <span
                            key={name}
                            className="demo col-start-1 row-start-1"
                            style={{ animationName: animation, animationDuration: "8s", opacity: i === 0 ? 1 : 0 }}
                        >
                            {name}
                        </span>
                    ))}
                </span>
            </span>
        </>
    );
}

function RenameDemo() {
    return (
        <ul className="stage flex h-full flex-col justify-center gap-3 px-5 font-mono text-[0.8125rem]">
            {NAMES.map((name, i) => (
                <li key={name} className="flex items-center gap-2.5 border border-line-2 bg-card px-3 py-2.5">
                    <span className="text-tx-3 line-through decoration-line-3">{name}</span>
                    <ArrowRight className="size-3.5 shrink-0 text-tx-3" />
                    <span className="demo animate-[type_5s] font-medium whitespace-nowrap" style={{ animationDelay: `${i * 260}ms` }}>
                        helmet-{i + 1}.webp
                    </span>
                </li>
            ))}
        </ul>
    );
}

function CornersDemo({ photos }: { photos: Photos }) {
    return (
        <div className="checker flex h-full items-center justify-center">
            <Image
                src="/home/keycaps.webp"
                alt={getAlt(photos.keycaps)}
                width={1200}
                height={1200}
                unoptimized
                loading="lazy"
                className="demo aspect-square h-[78%] w-auto animate-[corners_8s] rounded-[1.75rem] object-cover"
            />
        </div>
    );
}

function DrawDemo({ photos, note }: { photos: Photos; note: string }) {
    const stroke = { fill: "none", stroke: "#ff5b1f", strokeWidth: 10, strokeLinecap: "round", strokeLinejoin: "round", pathLength: 1, strokeDasharray: "1 2" } as const;
    return (
        <>
            <Image src="/home/helmet.webp" alt={getAlt(photos.helmet)} width={1200} height={800} unoptimized loading="lazy" className={FILL} />
            <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
                <path className="demo animate-[stroke_6s]" {...stroke} d="M884 322c-64-44-240-42-276 28-34 70 6 146 128 148 124 2 186-52 180-112-3-30-18-52-46-72" />
                <path className="demo animate-[stroke_6s] [animation-delay:500ms]" {...stroke} d="M400 372c44-50 106-60 164-18" />
                <path className="demo animate-[stroke_6s] [animation-delay:800ms]" {...stroke} d="M536 312l32 44-54 12" />
            </svg>
            <span className="demo absolute top-[40%] right-[69%] animate-[type_6s] text-lg font-semibold whitespace-nowrap text-[#ff7a3d] sm:right-[68%] sm:text-2xl">{note}</span>
        </>
    );
}

/** Every image tool at work on the same photos. */
export function ToolBento({ locale }: { locale: Locale }) {
    const t = translate(homeMessages, locale);
    const photos = translate(photoMessages, locale);
    const small = "h-76 lg:col-span-4 lg:h-80";
    return (
        <ul className="mt-9 grid gap-3 lg:mt-14 lg:grid-cols-12">
            <Tile row={BACKGROUND} locale={locale} className="h-110 lg:col-span-5 lg:h-130">
                <BackgroundDemo photos={photos} />
            </Tile>
            <Tile row={COMPRESS} locale={locale} className="lg:col-span-7 lg:h-130">
                <CompressDemo locale={locale} photos={photos} />
            </Tile>
            <Tile row={CONVERT} locale={locale} className={small}>
                <ConvertDemo />
            </Tile>
            <Tile row={RESIZE} locale={locale} className={small}>
                <ResizeDemo photos={photos} />
            </Tile>
            <Tile row={RENAME} locale={locale} className={small}>
                <RenameDemo />
            </Tile>
            <Tile row={CORNERS} locale={locale} className="h-76 lg:col-span-4 lg:h-88">
                <CornersDemo photos={photos} />
            </Tile>
            <Tile row={DRAW} locale={locale} className="h-76 lg:col-span-8 lg:h-88">
                <DrawDemo photos={photos} note={t.drawNote} />
            </Tile>
        </ul>
    );
}
