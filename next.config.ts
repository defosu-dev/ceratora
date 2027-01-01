import type { NextConfig } from "next";

const EMPTY = { browser: "./lib/empty.ts" };

const nextConfig: NextConfig = {
    turbopack: { resolveAlias: { fs: EMPTY, path: EMPTY, crypto: EMPTY } },
    async headers() {
        return [
            {
                source: "/sw.js",
                headers: [
                    {
                        key: "Content-Type",
                        value: "application/javascript; charset=utf-8",
                    },
                    {
                        key: "Cache-Control",
                        value: "no-cache, no-store, must-revalidate",
                    },
                    {
                        key: "Content-Security-Policy",
                        value: "default-src 'self'; script-src 'self'",
                    },
                ],
            },
            {
                source: "/manifest.webmanifest",
                headers: [
                    {
                        key: "Cache-Control",
                        value: "no-cache, must-revalidate",
                    },
                ],
            },
        ];
    },
};

export default nextConfig;
