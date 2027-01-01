import { cn } from "@/lib/utils";
import type { CSSProperties } from "react";

interface Drip {
    /** Place along the edge, in %. */
    x: number;
    width: number;
    length: number;
    /** Only where there is room for it. */
    wide?: boolean;
}

/** Glaze that ran over the edge: an orange rim with drops under it. */
export function GlazeEdge({ drips, className }: { drips: Drip[]; className?: string }) {
    return (
        <div aria-hidden className={cn("glaze pointer-events-none relative z-10 h-2 bg-[linear-gradient(#ff8149,#ff5b1f_60%)]", className)}>
            <svg className="absolute size-0">
                <linearGradient id="glaze">
                    <stop offset="0" stopColor="#ff7b41" />
                    <stop offset="0.45" stopColor="#ff5b1f" />
                    <stop offset="1" stopColor="#d9440e" />
                </linearGradient>
            </svg>
            {drips.map(({ x, width, length, wide }, i) => {
                const r = width * 0.9;
                const full = width + 2 * r;
                const [left, right] = [r, r + width];
                const drop = width * 0.62;
                const middle = full / 2;
                const neck = length - width * 1.9;
                return (
                    <svg
                        key={x}
                        width={full}
                        height={length + 2}
                        viewBox={`0 0 ${full} ${length + 2}`}
                        className={cn("absolute top-[calc(100%-1px)] -translate-x-1/2 overflow-hidden", wide && "hidden lg:block")}
                        style={{ left: `${x}%` }}
                    >
                        <g fill="url(#glaze)">
                            <path d={`M0 0C${r * 0.75} 0 ${left} ${r * 0.35} ${left} ${r * 1.3}H${right}C${right} ${r * 0.35} ${full - r * 0.75} 0 ${full} 0Z`} />
                            <g className="drip" style={{ "--run": `${r * 1.3 - length}px`, "--late": `${i * 3}%` } as CSSProperties}>
                                <path
                                    d={`M${left} -4V${neck}C${left} ${neck + width * 0.7} ${middle - drop} ${length - drop * 1.7} ${middle - drop} ${length - drop}A${drop} ${drop} 0 0 0 ${middle + drop} ${length - drop}C${middle + drop} ${length - drop * 1.7} ${right} ${neck + width * 0.7} ${right} ${neck}V-4Z`}
                                />
                                <path
                                    d={`M${left + width * 0.24} ${r}V${neck}C${left + width * 0.24} ${neck + width * 0.7} ${middle - drop * 0.62} ${length - drop * 1.6} ${middle - drop * 0.6} ${length - drop}`}
                                    fill="none"
                                    stroke="#fff"
                                    strokeOpacity="0.5"
                                    strokeWidth={Math.max(1.5, width * 0.12)}
                                    strokeLinecap="round"
                                />
                            </g>
                        </g>
                    </svg>
                );
            })}
        </div>
    );
}

/** Marks of fingers on a turning wheel. */
export function WheelRings({ className }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="0 0 600 600" fill="none" stroke="currentColor" className={cn("wheel pointer-events-none absolute", className)}>
            {Array.from({ length: 17 }, (_, i) => {
                const radius = 42 + i * 15.5 + (i % 3) * 2.5;
                const around = 2 * Math.PI * radius;
                // Each ring is open in its own place, or the turning wouldn't show.
                const gap = around * (0.05 + ((i * 7) % 5) * 0.035);
                return (
                    <circle
                        key={i}
                        cx={300}
                        cy={300}
                        r={radius}
                        strokeWidth={i % 4 === 0 ? 2 : 1}
                        strokeLinecap="round"
                        strokeDasharray={`${around - gap} ${gap}`}
                        transform={`rotate(${(i * 47) % 360} 300 300)`}
                    />
                );
            })}
        </svg>
    );
}
