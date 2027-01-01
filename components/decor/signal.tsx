import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

const TAB = "[clip-path:polygon(0_0,100%_0,100%_35%,76%_35%,calc(76%-1.75rem)_100%,calc(24%+1.75rem)_100%,24%_35%,0_35%)]";

/** The lower edge of a dark part: a cut plate with a lit rim and a signal running through it. */
export function SignalEdge() {
    return (
        <div aria-hidden className="pointer-events-none relative z-10 h-11 [clip-path:inset(0_0_-2rem)] lg:h-14">
            <div className="absolute inset-0 filter-[drop-shadow(0_2px_0_var(--acc))_drop-shadow(0_5px_12px_rgb(255_91_31/0.3))]">
                <div className={cn("dark absolute inset-0 bg-bg", TAB)}>
                    <div className="signal absolute bottom-3.5 left-1/2 h-2.5 w-[min(24rem,36vw)] -translate-x-1/2 overflow-hidden bg-line-2 lg:bottom-4">
                        <i className="absolute inset-y-0 left-0 w-1/3 animate-[signal_3.2s_linear_infinite] bg-[linear-gradient(90deg,transparent,var(--acc))]" />
                    </div>
                </div>
            </div>
        </div>
    );
}

const RING = { cx: 300, cy: 300, fill: "none", stroke: "currentColor" } as const;

/** A sight with rings that turn against each other. */
export function Reticle({ className }: { className?: string }) {
    return (
        <div aria-hidden className={cn("pointer-events-none absolute", className)}>
            <svg viewBox="0 0 600 600" className="turn absolute inset-0 size-full">
                <circle {...RING} r={286} strokeWidth={14} pathLength={720} strokeDasharray="1 5" />
                <circle {...RING} r={268} pathLength={360} strokeDasharray="82 8" />
                <circle {...RING} r={286} strokeWidth={14} pathLength={360} strokeDasharray="20 160" className="text-acc/60" />
            </svg>
            <svg viewBox="0 0 600 600" className="turn absolute inset-0 size-full [animation-direction:reverse] [animation-duration:54s]">
                <circle {...RING} r={226} strokeWidth={5} pathLength={360} strokeDasharray="44 16 8 52" />
                <circle {...RING} r={204} pathLength={360} strokeDasharray="2 2" />
                <circle {...RING} r={226} strokeWidth={5} pathLength={360} strokeDasharray="8 352" strokeDashoffset={-60} className="text-acc" />
            </svg>
            <svg viewBox="0 0 600 600" className="absolute inset-0 size-full">
                <circle {...RING} r={140} />
                <circle {...RING} r={118} strokeWidth={8} pathLength={120} strokeDasharray="1 2" />
                <path d="M300 182V212M300 388V418M182 300H212M388 300H418" stroke="currentColor" />
                <path d="M288 300H312M300 288V312" stroke="var(--acc)" strokeWidth={2} />
            </svg>
        </div>
    );
}

/** Left %, seconds a drop takes, when it starts, length in rem. */
const DROPS = [
    [3, 1.1, 0, 5],
    [9, 0.8, 0.5, 7],
    [14, 1.4, 0.2, 4],
    [21, 0.9, 0.7, 6],
    [27, 1.2, 0.1, 5],
    [34, 1, 0.6, 7],
    [42, 1.5, 0.3, 4],
    [55, 1.1, 0.8, 5],
    [63, 0.9, 0.2, 7],
    [70, 1.3, 0.5, 5],
    [77, 0.8, 0, 6],
    [84, 1.2, 0.4, 4],
    [90, 1, 0.9, 7],
    [96, 1.4, 0.3, 5],
];

/** Rain over the city, with two far lights that cross the sky. */
export function Rain() {
    return (
        <>
            {DROPS.map(([left, duration, delay, length]) => (
                <i
                    key={left}
                    className="absolute top-0 w-px animate-[rain_1s_linear_infinite_backwards] bg-[linear-gradient(transparent,rgb(214_226_235/0.4))]"
                    style={{ left: `${left}%`, height: `${length}rem`, animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
                />
            ))}
            {[
                { top: "17%", duration: "26s", "--from": "-2vw", "--to": "102vw", background: "#ff8a4a" },
                { top: "25%", duration: "38s", "--from": "102vw", "--to": "-2vw", background: "#6fe3dc" },
            ].map(({ duration, ...style }) => (
                <i
                    key={duration}
                    className="absolute left-0 h-0.5 w-2 animate-[fly_26s_linear_infinite] rounded-full shadow-[0_0_8px_1px_rgb(255_138_74/0.6)]"
                    style={{ ...style, animationDuration: duration } as CSSProperties}
                />
            ))}
        </>
    );
}
