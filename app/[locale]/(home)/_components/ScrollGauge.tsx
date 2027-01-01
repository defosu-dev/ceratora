"use client";

import { useEffect, useRef } from "react";

/** How far down the page this is. Only where the margin is wide. */
export function ScrollGauge() {
    const gauge = useRef<HTMLDivElement>(null);
    const mark = useRef<HTMLSpanElement>(null);
    useEffect(() => {
        const scroller = gauge.current?.parentElement?.parentElement;
        if (!scroller) return;
        const update = () => {
            const way = Math.min(1, scroller.scrollTop / Math.max(1, scroller.scrollHeight - scroller.clientHeight));
            gauge.current?.style.setProperty("--way", String(way));
            gauge.current?.style.setProperty("opacity", String(Math.min(1, way * 12)));
            if (mark.current) mark.current.textContent = `${String(Math.round(way * 100)).padStart(3, "0")}%`;
        };
        update();
        scroller.addEventListener("scroll", update, { passive: true });
        return () => scroller.removeEventListener("scroll", update);
    }, []);
    return (
        <div aria-hidden className="pointer-events-none sticky top-0 z-30 h-0">
            <div ref={gauge} className="absolute top-[24vh] right-7 hidden h-[46vh] w-px bg-[#858a92]/40 opacity-0 min-[90rem]:block">
                <i className="absolute inset-0 origin-top scale-y-(--way) bg-acc" />
                {Array.from({ length: 21 }, (_, i) => (
                    <i key={i} className="absolute right-0 h-px bg-[#858a92]/70" style={{ top: `${i * 5}%`, width: i % 5 === 0 ? 10 : 5 }} />
                ))}
                <span ref={mark} className="label absolute top-[calc(var(--way)*100%)] right-4 -translate-y-1/2 bg-acc px-1.5 text-[0.625rem] font-semibold text-on-acc" />
            </div>
        </div>
    );
}
