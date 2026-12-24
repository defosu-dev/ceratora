"use client";

import { shellMessages } from "@/lib/i18n/shell";
import { useCallback } from "react";
import { toast } from "react-toastify";
import { useText } from "./useText";

/** Copies text or an image and says whether it worked. */
export function useCopy() {
    const t = useText(shellMessages);
    return useCallback(
        async (content: string | Blob) => {
            try {
                if (typeof content === "string") {
                    await navigator.clipboard.writeText(content);
                } else {
                    await navigator.clipboard.write([
                        new ClipboardItem({ [content.type]: content }),
                    ]);
                }
                toast.success(t.copied, { toastId: "copied", autoClose: 1500 });
            } catch {
                toast.error(t.copyFailed, { toastId: "copied" });
            }
        },
        [t],
    );
}
