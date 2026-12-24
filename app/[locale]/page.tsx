import Link from "next/link";
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    return <Link href={`/${locale}/image-tools`}>Image tools</Link>;
}
