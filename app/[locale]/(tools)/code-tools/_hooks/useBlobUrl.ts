"use client";

import { useEffect, useState } from "react";

/** An address for <img>; freed when the blob changes. */
export function useBlobUrl(blob: Blob | null | undefined): string | null {
    const [url, setUrl] = useState<string | null>(null);
    useEffect(() => {
        if (!blob) return;
        const next = URL.createObjectURL(blob);
        // The address has to be made and freed together with the blob.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setUrl(next);
        return () => {
            URL.revokeObjectURL(next);
            setUrl(null);
        };
    }, [blob]);
    return url;
}
