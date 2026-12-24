import { CODE_TOOLS, getTool } from "@/lib/code/tools";
import { isLocale, LOCALES } from "@/lib/i18n";
import { getPageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolView } from "../_tools/ToolView";

interface PageProps {
    params: Promise<{ locale: string; tool: string }>;
}

export const generateStaticParams = () => CODE_TOOLS.map(({ id }) => ({ tool: id }));
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { locale, tool: id } = await params;
    const tool = getTool(id);
    if (!isLocale(locale) || !tool) return {};
    const language = LOCALES.indexOf(locale);
    return getPageMetadata({
        locale,
        path: `/code-tools/${tool.id}`,
        title: `${tool.name[language]}: ${tool.summary[language]}`,
        description: tool.description[language],
    });
}

export default async function CodeToolPage({ params }: PageProps) {
    const tool = getTool((await params).tool);
    if (!tool) notFound();
    return <ToolView tool={tool.id} />;
}
