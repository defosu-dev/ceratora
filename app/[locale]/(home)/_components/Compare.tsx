"use client";

import { formatBytes, formatChange, getChange } from "@/lib/files";
import { homeMessages } from "@/lib/i18n/home";
import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { useText } from "@/app/[locale]/_components/useText";
import { photoMessages } from "@/lib/i18n/photos";
import { getAlt } from "@/lib/site";
import { cn } from "@/lib/utils";
import { MoveHorizontal } from "lucide-react";
import Image from "next/image";
import { type CSSProperties, useState } from "react";
import { HERO } from "./samples";

const PHOTO = "pointer-events-none absolute inset-0 size-full object-cover object-[50%_45%]";
const CHIP = "label absolute bottom-0 flex h-7 items-center gap-2 border bg-bg/85 px-2.5 text-[0.625rem] whitespace-nowrap backdrop-blur-sm sm:text-[0.6875rem]";

/** The same photo before and after, with a line to drag. */
export function Compare({ className, photoClassName }: { className?: string; photoClassName?: string }) {
    const { locale } = useAppProvider();
    const t = useText(homeMessages);
    const photos = useText(photoMessages);
    const [split, setSplit] = useState<number | null>(null);
    return (
        <div
            className={cn("group/compare isolate overflow-hidden bg-bg", split === null && "animate-[sweep_7s_cubic-bezier(0.65,0,0.35,1)_1.2s_1_both]", className)}
            style={{ "--rest": 62, "--low": 40, "--high": 86, "--split": split ?? 62 } as CSSProperties}
        >
            {/* The black of the photo is never darker than the page. */}
            <div className={cn("absolute inset-0 mix-blend-lighten", photoClassName)}>
                <Image src={HERO.src} alt={getAlt(photos.helmet)} width={1600} height={1067} unoptimized preload className={PHOTO} />
                <Image
                    src={HERO.original}
                    alt={getAlt(photos.helmet)}
                    width={1600}
                    height={1067}
                    unoptimized
                    loading="lazy"
                    className={cn(PHOTO, "[clip-path:inset(0_calc(100%-var(--split)*1%)_0_0)]")}
                />
            </div>
            <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[calc(var(--split)*1%)] w-px bg-acc shadow-[0_0_24px_2px_rgb(255_91_31/0.55)]">
                <span className="absolute top-1/2 left-1/2 flex size-9 -translate-1/2 items-center justify-center rounded-full border border-acc bg-bg text-acc-tx outline-offset-2 outline-acc group-has-[:focus-visible]/compare:outline-2">
                    <MoveHorizontal className="size-4" />
                </span>
                <span className="absolute bottom-16 left-0 lg:bottom-5">
                    <span className={cn(CHIP, "right-3 border-line-3 text-tx-2")}>JPG {formatBytes(HERO.before, locale)}</span>
                    <span className={cn(CHIP, "left-3 border-acc/60 font-semibold text-tx")}>
                        WebP {formatBytes(HERO.after, locale)}
                        <span className="hidden text-ok sm:inline">{formatChange(getChange(HERO.before, HERO.after))}</span>
                    </span>
                </span>
            </div>
            <input
                type="range"
                min={4}
                max={96}
                value={split ?? 62}
                aria-label={t.compareSlider}
                onChange={(e) => setSplit(Number(e.target.value))}
                onPointerDown={() => split === null && setSplit(62)}
                className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
            />
        </div>
    );
}
