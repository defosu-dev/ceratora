import { isLocale, translate } from "@/lib/i18n";
import { imageMessages } from "@/lib/i18n/image";
import { getPageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { ImageWorkspace } from "./_components/ImageWorkspace";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    if (!isLocale(locale)) return {};
    const t = translate(imageMessages, locale);
    return getPageMetadata({
        locale,
        path: "/image-tools",
        title: t.metaTitle,
        description: t.metaDescription,
    });
}

export default function ImageToolsPage() {
    return <ImageWorkspace />;
}
