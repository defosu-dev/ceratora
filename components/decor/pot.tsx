import { cn } from "@/lib/utils";
import { type ComponentProps, useId } from "react";

const BODY =
    "M68 16C68 27 75 33 75 45C75 61 26 74 26 124C26 172 54 202 60 236Q61 241 66 241H134Q139 241 140 236C146 202 174 172 174 124C174 74 125 61 125 45C125 33 132 27 132 16Z";
const GLAZE =
    "M20 -220H180V92C177 108 170 112 165 101C161 91 154 92 153 104V131A6.5 6.5 0 0 1 140 131V108C139 97 131 97 130 109V183A8.5 8.5 0 0 1 113 183V112C112 101 104 101 103 112V150A7 7 0 0 1 89 150V110C88 99 79 99 78 111V204A8 8 0 0 1 62 204V112C61 99 52 98 49 109C44 121 30 117 20 98Z";
const RINGS = [74, 92, 110, 128, 146, 164, 182, 200, 218];

/** How far the glaze still has to run at 0. */
const GLAZE_RUN = 214;

/** The vase from the photos: a wet shape, in the fire, or with glaze on it. */
export function Pot({
    look = "fired",
    glaze = 0,
    className,
    ...place
}: {
    look?: "raw" | "hot" | "fired";
    /** How much of it is covered, 0–1. */
    glaze?: number;
    className?: string;
} & Pick<ComponentProps<"svg">, "x" | "y" | "width" | "height">) {
    const id = useId();
    const isRaw = look === "raw";
    const stops = look === "hot" ? ["#ffb066", "#ff6a2b", "#b9320a"] : ["#56585d", "#2f3134", "#1b1c1e"];
    return (
        <svg aria-hidden viewBox="0 0 200 250" className={cn("overflow-visible", className)} {...place}>
            <defs>
                <clipPath id={`${id}c`}>
                    <path d={BODY} />
                </clipPath>
                <linearGradient id={`${id}b`}>
                    {stops.map((color, i) => (
                        <stop key={color} offset={[0.08, 0.5, 1][i]} stopColor={color} />
                    ))}
                </linearGradient>
                <linearGradient id={`${id}g`}>
                    <stop offset="0.1" stopColor="#ff8149" />
                    <stop offset="0.45" stopColor="#ff5b1f" />
                    <stop offset="0.95" stopColor="#c23a0a" />
                </linearGradient>
            </defs>
            {!isRaw && <ellipse cx="100" cy="242" rx="62" ry="5" className="fill-black/15 dark:fill-black/40" />}
            <path
                d={BODY}
                fill={isRaw ? "var(--raise)" : `url(#${id}b)`}
                stroke={isRaw ? "var(--tx-3)" : undefined}
                strokeWidth={1.5}
                strokeDasharray="5 4"
            />
            <g clipPath={`url(#${id}c)`}>
                <g fill="none" stroke={isRaw ? "var(--line-3)" : look === "hot" ? "#ffd19a" : "#fff"} strokeOpacity={isRaw ? 1 : look === "hot" ? 0.35 : 0.09}>
                    {RINGS.map((y) => (
                        <path key={y} d={`M10 ${y}Q100 ${y + 15} 190 ${y}`} />
                    ))}
                </g>
                {glaze > 0 && (
                    <g className="transition-transform duration-700 ease-out" style={{ transform: `translateY(${(glaze - 1) * GLAZE_RUN}px)` }}>
                        <path d={GLAZE} fill={`url(#${id}g)`} />
                        <g fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5" strokeLinecap="round">
                            <path d="M67 128V198M118 126V178M93.5 122V146M145 112V128" />
                            <path d="M52 80C42 88 37 97 36 106" strokeWidth="4" />
                        </g>
                    </g>
                )}
            </g>
            <ellipse cx="100" cy="16" rx="32" ry="5" fill={isRaw ? "var(--card)" : look === "hot" ? "#7a1f04" : "#0d0e0f"} stroke={isRaw ? "var(--tx-3)" : glaze > 0 ? "#ff5b1f" : "#5d6066"} strokeWidth={glaze > 0 ? 3 : 1.5} />
        </svg>
    );
}

/** The mouth of a kiln with a pot inside. */
export function Kiln({ className }: { className?: string }) {
    const id = useId();
    return (
        <svg aria-hidden viewBox="0 0 240 250" className={cn("overflow-visible", className)}>
            <defs>
                <radialGradient id={`${id}f`} cx="0.5" cy="0.95" r="0.95">
                    <stop offset="0" stopColor="#ffb347" />
                    <stop offset="0.38" stopColor="#ff5b1f" />
                    <stop offset="0.75" stopColor="#7d2307" />
                    <stop offset="1" stopColor="#1c0d07" />
                </radialGradient>
            </defs>
            <path d="M2 246V112A118 110 0 0 1 238 112V246Z" className="fill-[#d8cfc8] dark:fill-[#2b2623]" />
            {/* Bricks around the arch, then the joints of the walls. */}
            <path d="M21 246V112A99 91 0 0 1 219 112V246" fill="none" strokeWidth="36" strokeDasharray="21 2.5" className="stroke-[#a8683f] dark:stroke-[#6b3a22]" />
            <path d="M39 246V113A81 76 0 0 1 201 113V246Z" fill={`url(#${id}f)`} />
            <g className="fire" fill="#ffc46b" opacity="0.75">
                <path d="M52 246C46 222 62 214 58 190C74 206 78 226 74 246Z" />
                <path d="M166 246C162 224 180 212 176 184C194 204 196 228 188 246Z" />
            </g>
            <Pot look="hot" x={54} y={82} width={132} height={165} />
        </svg>
    );
}

/** For a page that isn't there. */
export function BrokenPot({ className }: { className?: string }) {
    const id = useId();
    const crack = "L88 62L104 88L84 116L112 138L96 166L122 184L112 214L128 262";
    const halves = [
        [`M0 -10H96${crack}H0Z`, "rotate(-3 60 241)"],
        [`M200 -10H96${crack}H200Z`, "translate(20 3) rotate(13 140 241)"],
    ];
    return (
        <svg aria-hidden viewBox="0 0 250 250" className={cn("overflow-visible", className)}>
            <defs>
                {halves.map(([d], i) => (
                    <clipPath key={d} id={`${id}${i}`}>
                        <path d={d} />
                    </clipPath>
                ))}
            </defs>
            <ellipse cx="122" cy="243" rx="100" ry="5" className="fill-black/15 dark:fill-black/40" />
            {halves.map(([d, transform], i) => (
                <g key={d} transform={transform}>
                    <g clipPath={`url(#${id}${i})`}>
                        <Pot glaze={1} width={200} height={250} />
                    </g>
                </g>
            ))}
            <g fill="#2f3134" stroke="#ff5b1f" strokeLinejoin="round" strokeWidth="2.5">
                <path d="M206 241L219 216L234 241Z" />
                <path d="M4 242L16 228L29 242Z" stroke="#56585d" />
                <path d="M178 243L186 232L196 243Z" stroke="#56585d" />
            </g>
        </svg>
    );
}
