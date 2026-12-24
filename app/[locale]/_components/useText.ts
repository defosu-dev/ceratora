"use client";

import { type Messages, translate } from "@/lib/i18n";
import { useAppProvider } from "./AppProvider";

/** The given messages in the current language. */
export function useText<T extends Messages>(messages: T) {
    const { locale } = useAppProvider();
    return translate(messages, locale);
}
