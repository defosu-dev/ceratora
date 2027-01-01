import { CODE_TOOLS } from "@/lib/code/tools";
import { LOCALES, type Text } from "@/lib/i18n";
import { codeMessages } from "@/lib/i18n/code";
import { homeMessages } from "@/lib/i18n/home";
import { imageMessages } from "@/lib/i18n/image";
import { getFullTitle } from "@/lib/seo";
import { describe, expect, it, vi } from "vitest";

const PAGES: [name: string, title: Text, description: Text][] = [
    ["home", homeMessages.metaTitle, homeMessages.metaDescription],
    ["image-tools", imageMessages.metaTitle, imageMessages.metaDescription],
    ["code-tools", codeMessages.metaTitle, codeMessages.metaDescription],
    ...CODE_TOOLS.map(({ id, title, description }): [string, Text, Text] => [id, title, description]),
];

describe.each(PAGES)("search texts of %s", (_, title, description) => {
    it.each(LOCALES.map((locale, i) => [locale, i] as const))("fit the limits in %s", (_, i) => {
        const titleLength = getFullTitle(title[i]).length;
        expect(titleLength).toBeGreaterThanOrEqual(45);
        expect(titleLength).toBeLessThanOrEqual(55);
        expect(description[i].length).toBeGreaterThanOrEqual(150);
        expect(description[i].length).toBeLessThanOrEqual(160);
    });
});

it("no two pages share a title or a description", () => {
    const texts = PAGES.flatMap(([, title, description]) => [...title, ...description]);
    expect(new Set(texts).size).toBe(texts.length);
});

it("drops the slash at the end of the site address", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com/");
    vi.resetModules();
    const { SITE_URL } = await import("@/lib/seo");
    vi.unstubAllEnvs();
    expect(SITE_URL).toBe("https://example.com");
});
