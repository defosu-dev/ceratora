"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { Brackets, HudButton, stagger } from "@/components/hud";
import { imageMessages } from "@/lib/i18n/image";
import { ClipboardPaste, FolderOpen, ImagePlus } from "lucide-react";

export function DropBox({
    onChoose,
    onPaste,
    dragging,
    children,
}: {
    onChoose: () => void;
    onPaste: () => void;
    dragging: boolean;
    children?: React.ReactNode;
}) {
    const t = useText(imageMessages);
    return (
        <div
            className={`relative flex flex-col items-center rounded-md border border-dashed bg-panel px-5 py-10 text-center transition-colors lg:py-16 ${
                dragging ? "border-acc bg-[color-mix(in_oklab,var(--acc)_8%,var(--panel))]" : "border-line-3"
            }`}
        >
            <Brackets size={13} offset={8} className={dragging ? "animate-breathe" : ""} />
            <span className="flex size-14 animate-breathe items-center justify-center rounded-md border border-acc/60 bg-acc/10 text-acc-tx">
                <ImagePlus className="size-6" />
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
            <p className="mt-7 text-xs text-tx-3">{t.localNote}</p>
            {children}
        </div>
    );
}

export function EmptyState(props: { onChoose: () => void; onPaste: () => void; dragging: boolean }) {
    const t = useText(imageMessages);
    const steps = [
        [t.step1, t.step1Hint],
        [t.step2, t.step2Hint],
        [t.step3, t.step3Hint],
    ];
    return (
        <div className="stage flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-5 lg:py-8">
            <div className="mx-auto w-full max-w-155">
                <h1 className="label mb-6 text-acc-tx">{t.title}</h1>
                <div className="animate-rise">
                    <DropBox {...props} />
                </div>
                <ol className="mt-6 grid grid-cols-3 gap-2">
                    {steps.map(([title, hint], i) => (
                        <li key={title} style={stagger(i + 2)} className="animate-rise rounded-sm border border-line-2 bg-card p-2.5 lg:px-3.5">
                            <span className="label text-[0.625rem] text-acc-tx">0{i + 1}</span>
                            <p className="text-xs font-medium lg:text-[0.8125rem]">{title}</p>
                            <p className="hidden text-[0.6875rem] text-tx-3 sm:block">{hint}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </div>
    );
}
