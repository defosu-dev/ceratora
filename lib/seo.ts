// lib/seo.ts

import type { Metadata } from "next";
import { SITE_NAME } from "./site";
import { DEFAULT_LOCALE, type Locale, LOCALES } from "./i18n";

/** Public address, set on the server that builds the site. A slash at its end would double in every link. */
export const SITE_URL = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000")
).replace(/\/+$/, "");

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

/** What a search engine shows, and the tab of the browser. */
export const getFullTitle = (title: string) => `${title} · ${SITE_NAME}`;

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
    const fullTitle = getFullTitle(title);
    const images = [{ url: "/og-image.jpg", width: 1200, height: 630, type: "image/jpeg", alt: SITE_NAME }];
    return {
        title: { absolute: fullTitle },
        description,
        alternates: { canonical: url, languages: getAlternates(path) },
        openGraph: {
            type: "website",
            siteName: SITE_NAME,
            locale: OG_LOCALES[locale],
            url,
            title: fullTitle,
            description,
            images,
        },
        twitter: { card: "summary_large_image", title: fullTitle, description, images },
    };
}
