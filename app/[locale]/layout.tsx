import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "../globals.css";
import { AppProvider } from "./_components/AppProvider";
import AppShell from "./_components/AppShell";
import { Locale } from "@/lib/i18n";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

const title = "Ceratora - Image Processing Tools";
const description =
    "Convert, compress and edit images directly in your browser";

const ogImage = {
    url: "/og-image.webp",
    width: 1200,
    height: 630,
    alt: title,
    type: "image/webp",
};

export const metadata: Metadata = {
    metadataBase: new URL(
        process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
    ),
    title,
    description,
    openGraph: {
        type: "website",
        siteName: "Ceratora",
        title,
        description,
        images: [ogImage],
    },
    twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImage.url],
    },
    icons: {
        icon: [
            { url: "/favicon.ico?v=2" },
            { url: "/icon.png?v=2", sizes: "512x512", type: "image/png" },
        ],
        apple: [
            { url: "/apple-icon.png?v=2", sizes: "180x180", type: "image/png" },
        ],
    },
};

export default async function RootLayout({
    children,
    params,
}: Readonly<{
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}>) {
    const { locale } = await params;
    return (
        <html lang={locale} suppressHydrationWarning>
            <head>
                {/* Лише тема — встановлюємо до рендеру, щоб уникнути FOUC */}
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
                            (function() {
                                try {
                                    const theme = localStorage.getItem('theme') ||
                                        (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
                                    if (theme === 'dark') {
                                        document.documentElement.classList.add('dark');
                                    }
                                } catch (e) {}
                            })();
                        `,
                    }}
                />
            </head>
            <body
                className={`${geistSans.variable} ${geistMono.variable} antialiased font-sans`}
                suppressHydrationWarning
            >
                <AppProvider initialLocale={locale as Locale}>
                    <AppShell>{children}</AppShell>
                </AppProvider>
            </body>
        </html>
    );
}
