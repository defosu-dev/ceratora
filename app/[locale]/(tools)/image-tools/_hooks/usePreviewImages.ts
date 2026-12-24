"use client";

import { BackgroundRemover } from "@/lib/backgroundRemover";
import { getBitmapSource } from "@/lib/image/decode";
import { fitWithin } from "@/lib/image/geometry";
import type { Entry } from "@/lib/image/store";
import { useEffect, useState } from "react";

/** Longest side of the copies shown on screen. */
const MAX_SIDE = 2048;

function useBitmap(load: (() => Promise<Blob>) | null, key: string, entry: Entry | null) {
    const [state, setState] = useState<{
        key: string;
        bitmap: ImageBitmap | null;
        failed: boolean;
    } | null>(null);
    useEffect(() => {
        if (!load || !entry || entry.width === 0) return;
        let cancelled = false;
        let bitmap: ImageBitmap | null = null;
        const size = fitWithin(entry, MAX_SIDE, MAX_SIDE);
        load()
            .then((blob) =>
                createImageBitmap(blob, {
                    resizeWidth: size.width,
                    resizeHeight: size.height,
                    resizeQuality: "high",
                }),
            )
            .then((loaded) => {
                if (cancelled) return loaded.close();
                bitmap = loaded;
                setState({ key, bitmap, failed: false });
            })
            .catch(() => {
                if (!cancelled) setState({ key, bitmap: null, failed: true });
            });
        return () => {
            cancelled = true;
            // Coming back to this image must not find the closed bitmap.
            setState((current) => (current?.key === key ? null : current));
            // Let the last frame that uses it finish first.
            setTimeout(() => bitmap?.close(), 500);
        };
        // The key stands for the loader and the entry.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, entry?.width]);
    return state?.key === key
        ? state
        : { key, bitmap: null, failed: false };
}

/** Screen-sized copies of the image and of its cut-out. */
export function usePreviewImages(entry: Entry | null) {
    const wantsCutout = entry?.edits.background.removed ?? false;
    const [attempt, setAttempt] = useState(0);
    const photo = useBitmap(
        entry && (() => getBitmapSource(entry.file)),
        entry?.id ?? "",
        entry,
    );
    const cutout = useBitmap(
        entry && wantsCutout
            ? async () =>
                  BackgroundRemover.remove(await getBitmapSource(entry.file))
            : null,
        entry && wantsCutout ? `${entry.id}/cutout/${attempt}` : "",
        entry,
    );
    return {
        photo: photo.bitmap,
        cutout: wantsCutout ? cutout.bitmap : null,
        isRemoving: wantsCutout && !cutout.bitmap && !cutout.failed,
        removeFailed: wantsCutout && cutout.failed,
        retry: () => setAttempt((value) => value + 1),
    };
}
