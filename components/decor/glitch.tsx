import { cn } from "@/lib/utils";

/** A word on a screen with a bad signal. It is quiet most of the time. */
export function Glitch({ children, className }: { children: string; className?: string }) {
    return (
        <span aria-hidden className={cn("relative inline-block", className)}>
            <span className="glitch absolute inset-0 text-[#22c7bf] [--shift:-0.045em] [clip-path:inset(18%_0_58%)]">{children}</span>
            <span className="glitch absolute inset-0 text-acc [--shift:0.05em] [animation-delay:-1.7s] [clip-path:inset(60%_0_14%)]">{children}</span>
            <span className="relative [mask-image:linear-gradient(#000_24%,transparent_24%_27%,#000_27%_66%,transparent_66%_68%,#000_68%)]">{children}</span>
        </span>
    );
}
