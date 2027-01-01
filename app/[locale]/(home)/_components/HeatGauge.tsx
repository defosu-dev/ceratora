"use client";

import { useEffect, useRef } from "react";

const COLD = 20;
const HOT = 1240;
/** Where on the page the kiln is as hot as it gets: at its photo. */
const TOP = 0.9;

/** The kiln heats up on the way down the page. Only where the margin is wide. */
export function HeatGauge() {
    const gauge = useRef<HTMLDivElement>(null);
    const mark = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const scroller = gauge.current?.parentElement?.parentElement;
        if (!scroller) return;
        const update = () => {
            const way = scroller.scrollTop / Math.max(1, scroller.scrollHeight - scroller.clientHeight);
            const heat = Math.min(1, way / TOP);
            gauge.current?.style.setProperty("--heat", String(heat));
            gauge.current?.style.setProperty("opacity", String(Math.min(1, heat * 12)));
            if (mark.current) mark.current.textContent = `${Math.round(COLD + heat * (HOT - COLD))}°`;
        };
        update();
        scroller.addEventListener("scroll", update, { passive: true });
        return () => scroller.removeEventListener("scroll", update);
    }, []);
    return (
        <div aria-hidden className="pointer-events-none sticky top-0 z-30 h-0">
            <div ref={gauge} className="absolute top-[24vh] right-7 hidden h-[46vh] w-px bg-[#858a92]/40 opacity-0 min-[90rem]:block">
                <i className="absolute inset-0 origin-bottom scale-y-(--heat) bg-acc" />
                {[0, 25, 50, 75, 100].map((top) => (
                    <i key={top} className="absolute right-0 h-px w-2 bg-[#858a92]/70" style={{ top: `${top}%` }} />
                ))}
                <span ref={mark} className="label absolute top-[calc((1-var(--heat))*100%)] right-3 -translate-y-1/2 bg-acc px-1.5 text-[0.625rem] font-semibold text-on-acc" />
            </div>
        </div>
    );
}
