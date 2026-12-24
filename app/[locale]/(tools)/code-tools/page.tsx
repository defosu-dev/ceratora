import { isLocale, translate } from "@/lib/i18n";
import { codeMessages } from "@/lib/i18n/code";
import { getPageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { SmartPaste } from "./_tools/SmartPaste";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    if (!isLocale(locale)) return {};
    const t = translate(codeMessages, locale);
    return getPageMetadata({
        locale,
        path: "/code-tools",
        title: t.metaTitle,
        description: t.metaDescription,
    });
}

export default function CodeToolsPage() {
    return <SmartPaste />;
}
