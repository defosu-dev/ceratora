import { CODE_TOOLS } from "@/lib/code/tools";
import { LOCALES } from "@/lib/i18n";
import { getAlternates, SITE_URL } from "@/lib/seo";
import type { MetadataRoute } from "next";

const PATHS = ["", "/image-tools", "/code-tools", ...CODE_TOOLS.map(({ id }) => `/code-tools/${id}`)];

export default function sitemap(): MetadataRoute.Sitemap {
    return PATHS.flatMap((path) =>
        LOCALES.map((locale) => ({
            url: `${SITE_URL}/${locale}${path}`,
            alternates: {
                languages: Object.fromEntries(
                    Object.entries(getAlternates(path)).map(([language, url]) => [language, SITE_URL + url]),
                ),
            },
        })),
    );
}
