"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { IMAGE_ROWS } from "@/app/[locale]/_components/toolRows";
import { useText } from "@/app/[locale]/_components/useText";
import { Brackets, HudButton, stagger } from "@/components/hud";
import { format, LOCALES } from "@/lib/i18n";
import { imageMessages } from "@/lib/i18n/image";
import { photoMessages } from "@/lib/i18n/photos";
import { getSampleThumbnail, type Sample, SAMPLES } from "@/lib/image/samples";
import { getAlt } from "@/lib/site";
import { cn } from "@/lib/utils";
import { ClipboardPaste, FolderOpen, ImagePlus, Loader2, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { type Goal, startGoal, useUi } from "./uiState";

const GOALS = IMAGE_ROWS.map((row) => ({ ...row, goal: row.path.split("#")[1] as Goal }));

export function DropBox({
    onChoose,
    onPaste,
    dragging,
    icon: Icon = ImagePlus,
    next,
}: {
    onChoose: () => void;
    onPaste: () => void;
    dragging: boolean;
    icon?: LucideIcon;
    /** What opens once there is an image. */
    next?: string;
}) {
    const t = useText(imageMessages);
    return (
        <div
            className={`relative flex flex-col items-center rounded-md border border-dashed bg-panel px-5 py-8 text-center transition-colors lg:py-10 ${
                dragging ? "border-acc bg-[color-mix(in_oklab,var(--acc)_8%,var(--panel))]" : "border-line-3"
            }`}
        >
            <Brackets size={13} offset={8} className={dragging ? "animate-breathe" : ""} />
            <span className="flex size-14 animate-breathe items-center justify-center rounded-md border border-acc/60 bg-acc/10 text-acc-tx">
                <Icon key={next} className="size-6 animate-pop" />
            </span>
            <h2 className="mt-5 text-xl font-semibold tracking-tight text-balance lg:text-2xl">
                {dragging ? (
                    t.dropHere
                ) : (
                    <>
                        <span className="lg:hidden">{t.dropTitleMobile}</span>
                        <span className="hidden lg:inline">{t.dropTitle}</span>
                    </>
                )}
            </h2>
            <p className="mt-2 font-mono text-xs text-tx-3">{t.dropFormats}</p>
            <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
                <HudButton kind="primary" size="lg" icon={FolderOpen} onClick={onChoose}>{t.chooseFiles}</HudButton>
                <HudButton size="lg" icon={ClipboardPaste} onClick={onPaste}>
                    <span className="lg:hidden">{t.pasteShort}</span>
                    <span className="hidden lg:inline">{t.paste}</span>
                </HudButton>
            </div>
            <p key={next} className={cn("mt-6 animate-fade text-xs", next ? "font-medium text-acc-tx" : "text-tx-3")}>{next ?? t.localNote}</p>
        </div>
    );
}

export function EmptyState({
    onSample,
    ...props
}: {
    onChoose: () => void;
    onPaste: () => void;
    onSample: (sample: Sample) => Promise<void>;
    dragging: boolean;
}) {
    const photos = useText(photoMessages);
    const t = useText(imageMessages);
    const { locale } = useAppProvider();
    const language = LOCALES.indexOf(locale);
    const goal = useUi((state) => state.goal);
    const [loading, setLoading] = useState<Sample | null>(null);
    const picked = GOALS.find((row) => row.goal === goal);
    return (
        <div className="stage flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-5 lg:py-7">
            <div className="mx-auto w-full max-w-155 lg:my-auto">
                <h1 className="label mb-5 text-acc-tx">{t.title}</h1>
                <div className="animate-rise">
                    <DropBox {...props} icon={picked?.icon} next={picked && format(t.goalNext, { name: picked.title[language] })} />
                </div>
                <div className="mt-6 flex flex-col gap-x-6 gap-y-3 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="text-xs text-tx-3 sm:max-w-45">{t.noPhoto}</h2>
                    <ul className="grid grid-cols-4 gap-2">
                        {SAMPLES.map((name, i) => (
                            <li key={name}>
                                <button
                                    type="button"
                                    aria-label={format(t.trySample, { n: i + 1 })}
                                    disabled={loading !== null}
                                    onClick={() => {
                                        setLoading(name);
                                        void onSample(name).finally(() => setLoading(null));
                                    }}
                                    className="group relative block aspect-4/3 w-full overflow-hidden rounded-sm border border-line-2 transition-colors hover:border-acc sm:w-24"
                                >
                                    <Image
                                        src={getSampleThumbnail(name)}
                                        alt={getAlt(photos[name])}
                                        fill
                                        unoptimized
                                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-108"
                                    />
                                    {loading === name && (
                                        <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                                            <Loader2 className="size-5 animate-spin" />
                                        </span>
                                    )}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
                <h2 className="label mt-7 mb-2.5 text-[0.625rem] text-tx-3">{t.goals}</h2>
                <ul className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
                    {GOALS.map(({ goal: id, icon: Icon, title }, i) => (
                        <li key={id} style={stagger(i + 1)} className="animate-rise">
                            <button
                                type="button"
                                aria-pressed={id === goal}
                                onClick={() => startGoal(id === goal ? null : id)}
                                className={cn(
                                    "flex h-full min-h-9 w-full items-center gap-2 rounded-sm border bg-card px-3 py-1.5 text-left text-[0.8125rem] font-medium transition-colors active:scale-98",
                                    id === goal ? "border-acc text-tx shadow-[inset_0_0_0_0.5px_var(--acc)]" : "border-line-2 text-tx-2 hover:border-line-3 hover:text-tx",
                                )}
                            >
                                <Icon className={cn("size-4 shrink-0", id === goal ? "text-acc-tx" : "text-tx-3")} />
                                {title[language]}
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
