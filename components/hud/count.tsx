"use client";

import { useAppProvider } from "@/app/[locale]/_components/AppProvider";
import { formatBytes } from "@/lib/files";
import { useCountUp } from "@/lib/motion";

/** A file size that runs to its new value; screen readers get only the result. */
export function CountBytes({ value }: { value: number }) {
    const { locale } = useAppProvider();
    const shown = useCountUp(value) ?? value;
    return (
        <>
            <span aria-hidden>{formatBytes(Math.round(shown), locale)}</span>
            <span className="sr-only">{formatBytes(value, locale)}</span>
        </>
    );
}
