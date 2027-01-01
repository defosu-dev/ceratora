// lib/files.ts

import type { Locale } from "./i18n";

export function downloadBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Some browsers start the download after the click handler returns.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const downloadText = (text: string, name: string, type = "text/plain") =>
    downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), name);

const SIZE_UNITS: Record<Locale, [string, string, string, string]> = {
    en: ["B", "KB", "MB", "GB"],
    uk: ["Б", "КБ", "МБ", "ГБ"],
    ru: ["Б", "КБ", "МБ", "ГБ"],
};

/** "KB", or "КБ" for those who read Cyrillic. */
export const getKilobytes = (locale: Locale) => SIZE_UNITS[locale][1];

export function formatBytes(bytes: number, locale: Locale): string {
    const [b, kilo, mega, giga] = SIZE_UNITS[locale];
    const round = (value: number, digits: number) =>
        locale === "en" ? value.toFixed(digits) : value.toFixed(digits).replace(".", ",");
    if (bytes < 1024) return `${Math.round(bytes)} ${b}`;
    const kb = bytes / 1024;
    if (kb < 1000) return `${round(kb, 1)} ${kilo}`;
    const mb = kb / 1024;
    return mb < 1000 ? `${round(mb, 1)} ${mega}` : `${round(mb / 1024, 2)} ${giga}`;
}

/** Change from one size to another in whole percent; negative is smaller. */
export const getChange = (before: number, after: number) =>
    before > 0 ? Math.round(((after - before) / before) * 100) : 0;

/** −70%, +12% or 0%, with a real minus sign. */
export const formatChange = (percent: number) =>
    percent < 0 ? `−${-percent}%` : percent > 0 ? `+${percent}%` : "0%";
