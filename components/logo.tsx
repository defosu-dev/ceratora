import { cn } from "@/lib/utils";

/** The mark alone: it takes the colour of the text, so it fits any background. */
export function Logo({ className }: { className?: string }) {
    return (
        <svg aria-hidden viewBox="122 120 509 510" className={cn("shrink-0", className)}>
            <path fill="currentColor" d="M227 120H542L631 209V271H529V221H265L223 263V527H487L384 630H212L122 540V225Z" />
            <path fill="#F26E14" d="M529 478H631V540L541 630H411L529 512Z" />
        </svg>
    );
}
