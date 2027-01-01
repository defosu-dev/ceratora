"use client";

import { useText } from "@/app/[locale]/_components/useText";
import { format } from "@/lib/i18n";
import { imageMessages } from "@/lib/i18n/image";
import { type IncomingFile, isArchive, toIncoming } from "@/lib/image/import";
import { getSample, type Sample } from "@/lib/image/samples";
import { addFiles } from "@/lib/image/store";
import { useCallback } from "react";
import { toast } from "react-toastify";

/** Adds files to the batch and tells about archives and skipped files. */
export function useAddFiles() {
    const t = useText(imageMessages);

    const add = useCallback(
        async (incoming: IncomingFile[]) => {
            const unpacking = incoming.some(({ file }) => isArchive(file))
                ? toast.loading(t.unpacking)
                : null;
            const summary = await addFiles(incoming);
            if (unpacking !== null) toast.dismiss(unpacking);
            for (const name of summary.emptyArchives) {
                toast.warn(format(t.emptyArchive, { name }));
            }
            if (summary.skipped > 0) {
                toast.info(format(t.notImages, { n: summary.skipped }));
            }
            return summary;
        },
        [t],
    );

    /** For a button; browsers may ask for permission. */
    const pasteFromClipboard = useCallback(async () => {
        try {
            const items = await navigator.clipboard.read();
            const files: File[] = [];
            for (const item of items) {
                // One item can hold the same image in several formats.
                const type = item.types.find((other) => other.startsWith("image/"));
                if (!type) continue;
                const blob = await item.getType(type);
                const extension = type.split("/")[1].replace(/\+.*/, "");
                files.push(new File([blob], `image.${extension}`, { type }));
            }
            if (files.length === 0) toast.info(t.clipboardEmpty);
            else await add(toIncoming(files));
        } catch {
            toast.info(t.clipboardBlocked);
        }
    }, [add, t]);

    /** Photos to try the tools on. */
    const addSamples = useCallback(
        async (samples: Sample[]) => {
            try {
                await add(toIncoming(await Promise.all(samples.map(getSample))));
            } catch {
                toast.error(t.sampleFailed);
            }
        },
        [add, t],
    );

    return { add, addSamples, pasteFromClipboard };
}
