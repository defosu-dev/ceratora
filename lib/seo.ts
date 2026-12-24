// lib/seo.ts

import type { Metadata } from "next";
import { DEFAULT_LOCALE, type Locale, LOCALES } from "./i18n";

/** Public address, set on the server that builds the site. */
export const SITE_URL =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000");

const OG_LOCALES: Record<Locale, string> = {
    uk: "uk_UA",
    en: "en_US",
    ru: "ru_RU",
};

/** The same page in every language, for search engines. */
export const getAlternates = (path: string) => ({
    ...Object.fromEntries(
        LOCALES.map((locale) => [locale, `/${locale}${path}`]),
    ),
    "x-default": `/${DEFAULT_LOCALE}${path}`,
});

/** `path` starts with a slash, or is empty for the home page. */
export function getPageMetadata({
    locale,
    path,
    title,
    description,
}: {
    locale: Locale;
    path: string;
    title: string;
    description: string;
}): Metadata {
    const url = `/${locale}${path}`;
    const images = [{ url: "/og-image.webp", width: 1200, height: 630 }];
    return {
        title,
        description,
        alternates: { canonical: url, languages: getAlternates(path) },
        openGraph: {
            type: "website",
            siteName: "Ceratora",
            locale: OG_LOCALES[locale],
            url,
            title,
            description,
            images,
        },
        twitter: { card: "summary_large_image", title, description, images },
    };
}
