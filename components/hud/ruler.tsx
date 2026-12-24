import { cn } from "@/lib/utils";

/** Marks along a side of a picture; `size` is its length on the screen. */
export function Ruler({ length, size, vertical }: { length: number; size: number; vertical?: boolean }) {
    // Labels need room: a short ruler has only the middle and the ends, or just the ends.
    const labelStep = size < 140 ? 24 : size < 280 ? 12 : 6;
    return (
        <div
            aria-hidden
            className={cn(
                "pointer-events-none absolute font-mono text-[0.5625rem] leading-none text-tx-3",
                vertical ? "inset-y-0 right-full mr-2.5 w-2.5 border-r border-line-2" : "inset-x-0 bottom-full mb-2.5 h-2.5 border-b border-line-2",
            )}
        >
            {Array.from({ length: 25 }, (_, i) => {
                const major = i % 6 === 0;
                const position = `${(i / 24) * 100}%`;
                return (
                    <i
                        key={i}
                        className={cn(
                            "absolute not-italic",
                            vertical ? "right-0 h-px" : "bottom-0 w-px",
                            major ? "bg-tx-3" : "bg-line-2",
                            major ? (vertical ? "w-2.5" : "h-2.5") : vertical ? "w-1" : "h-1",
                        )}
                        style={vertical ? { top: position } : { left: position }}
                    >
                        {i % labelStep === 0 && (i > 0 || !vertical) && (
                            <span
                                className={cn(
                                    "absolute",
                                    vertical ? "right-0 bottom-1" : "bottom-1 left-1",
                                    !vertical && i === 24 && "right-1 left-auto",
                                )}
                            >
                                {Math.round((length * i) / 24)}
                            </span>
                        )}
                    </i>
                );
            })}
        </div>
    );
}
