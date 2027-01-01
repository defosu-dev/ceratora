import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const SEGMENTS = 48;
const ARC = { cx: 100, cy: 100, fill: "none", stroke: "currentColor", pathLength: SEGMENTS * 5 } as const;

/** A ring of segments that light up with the progress. */
export function Core({ progress, children, className }: { /** 0–1 */ progress: number; children?: ReactNode; className?: string }) {
    const lit = Math.round(progress * SEGMENTS);
    return (
        <div aria-hidden className={cn("relative flex aspect-square items-center justify-center text-acc", className)}>
            <svg viewBox="0 0 200 200" className="absolute inset-0 size-full -rotate-90">
                <circle {...ARC} r={84} strokeWidth={16} strokeDasharray="3 2" className="text-line-2" />
                {lit > 0 && <circle {...ARC} r={84} strokeWidth={16} strokeDasharray={`${"3 2 ".repeat(lit - 1)}3 ${SEGMENTS * 5}`} />}
            </svg>
            <svg viewBox="0 0 200 200" className="turn absolute inset-0 size-full [animation-duration:14s]">
                <circle {...ARC} r={66} strokeWidth={2} strokeDasharray="52 28" />
                <circle {...ARC} r={97} strokeWidth={1} strokeDasharray="24 56" className="text-line-3" />
            </svg>
            <svg viewBox="0 0 200 200" className="turn absolute inset-0 size-full [animation-direction:reverse] [animation-duration:22s]">
                <circle {...ARC} r={57} strokeWidth={5} strokeDasharray="1 4" className="text-line-3" />
            </svg>
            <span className="relative font-mono font-semibold text-tx">{children}</span>
        </div>
    );
}

const PINS = [46, 64, 82, 100, 118, 136, 154];
const TRACES = ["M0 82H38", "M0 128H20L30 118H38", "M162 72H170L180 62H200", "M162 110H200"];

/** The processor that does the work, with signals on the way in and out. */
export function Chip({ className }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 200 200" className={cn("overflow-visible", className)}>
            <g stroke="var(--line-3)" strokeWidth={5}>
                {PINS.map((at) => (
                    <path key={at} d={`M${at} 24V38M${at} 162V176M24 ${at}H38M162 ${at}H176`} />
                ))}
            </g>
            <g fill="none" strokeWidth={2.5}>
                {TRACES.map((d, i) => (
                    <g key={d}>
                        <path d={d} stroke="var(--line-3)" />
                        <path d={d} stroke="var(--acc)" pathLength={100} strokeDasharray="30 100" className="demo demo-loop animate-[trace_1.6s]" style={{ animationDelay: `${i * 0.35}s` }} />
                    </g>
                ))}
            </g>
            <path d="M48 36H152L164 48V152L152 164H48L36 152V48Z" fill="var(--card)" stroke="var(--line-3)" strokeWidth={2} />
            <path d="M58 66L66 58H134L142 66V134L134 142H66L58 134Z" fill="var(--acc)" className="[filter:drop-shadow(0_0_14px_rgb(255_91_31/0.55))]" />
            <g fill="none" stroke="#140804" strokeWidth={3}>
                <path d="M74 84V74H84M116 74H126V84M126 116V126H116M84 126H74V116" />
                <path d="M88 88H112V112H88Z" fill="#140804" />
            </g>
            <circle cx={50} cy={50} r={3} fill="var(--line-3)" />
        </svg>
    );
}
