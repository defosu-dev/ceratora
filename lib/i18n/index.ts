// lib/i18n/index.ts
//
// Texts live next to each other in all languages: [Ukrainian, English, Russian].

export const LOCALES = ["uk", "en", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_NAMES: Record<Locale, string> = {
    uk: "Українська",
    en: "English",
    ru: "Русский",
};

export type Text = readonly [uk: string, en: string, ru: string];
export type Messages = Record<string, Text>;
export type Translated<T extends Messages> = { [K in keyof T]: string };

export const isLocale = (value: string): value is Locale =>
    LOCALES.includes(value as Locale);

/** Keeps the keys typed while checking that every text has all languages. */
export const defineMessages = <T extends Messages>(messages: T) => messages;

const cache = new WeakMap<Messages, Map<Locale, Record<string, string>>>();

/** The messages in one language. The result is stable between calls. */
export function translate<T extends Messages>(
    messages: T,
    locale: Locale,
): Translated<T> {
    let byLocale = cache.get(messages);
    if (!byLocale) cache.set(messages, (byLocale = new Map()));
    let result = byLocale.get(locale);
    if (!result) {
        const index = LOCALES.indexOf(locale);
        result = Object.fromEntries(
            Object.entries(messages).map(([key, text]) => [key, text[index]]),
        );
        byLocale.set(locale, result);
    }
    return result as Translated<T>;
}

/** Replaces {name} placeholders. */
export const format = (
    text: string,
    values: Record<string, string | number>,
) =>
    text.replace(/\{(\w+)\}/g, (match, key: string) =>
        key in values ? String(values[key]) : match,
    );

/** Picks a plural form from "one|few|many" (English: "one|many"). */
export function plural(locale: Locale, count: number, forms: string): string {
    const list = forms.split("|");
    const rule = new Intl.PluralRules(locale).select(count);
    const index =
        rule === "one" ? 0 : rule === "few" && list.length > 2 ? 1 : -1;
    return list.at(index)!.replace("{n}", String(count));
}
