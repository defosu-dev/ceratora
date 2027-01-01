import type { MetadataRoute } from "next";

const SHORTCUT_ICONS = [{ src: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }];

export default function manifest(): MetadataRoute.Manifest {
    return {
        id: "/",
        name: "Ceratora: image and code tools",
        short_name: "Ceratora",
        description:
            "Image and code tools that run on your device and never upload your files",
        start_url: "/",
        scope: "/",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        orientation: "any",
        background_color: "#0f1011",
        theme_color: "#0f1011",
        categories: ["photo", "utilities", "productivity", "developer"],
        launch_handler: {
            client_mode: ["focus-existing", "auto"],
        },
        icons: [
            {
                src: "/icons/icon-192x192.png",
                sizes: "192x192",
                type: "image/png",
                purpose: "any",
            },
            {
                src: "/icons/icon-512x512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "any",
            },
            {
                src: "/icons/icon-maskable-192x192.png",
                sizes: "192x192",
                type: "image/png",
                purpose: "maskable",
            },
            {
                src: "/icons/icon-maskable-512x512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "maskable",
            },
        ],
        // Addresses without a language open in the one the user has chosen.
        shortcuts: [
            { name: "Image tools", url: "/image-tools", icons: SHORTCUT_ICONS },
            { name: "Code tools", url: "/code-tools", icons: SHORTCUT_ICONS },
        ],
        // The service worker takes the files, so they stay on the device.
        share_target: {
            action: "/share",
            method: "post",
            enctype: "multipart/form-data",
            params: {
                title: "title",
                text: "text",
                url: "url",
                files: [{ name: "images", accept: ["image/*", ".heic", ".heif", "application/zip", ".zip"] }],
            },
        },
        file_handlers: [
            {
                action: "/image-tools",
                accept: {
                    "image/png": [".png"],
                    "image/jpeg": [".jpg", ".jpeg"],
                    "image/webp": [".webp"],
                    "image/gif": [".gif"],
                    "image/bmp": [".bmp"],
                    "image/avif": [".avif"],
                    "image/heic": [".heic"],
                    "image/heif": [".heif"],
                    "image/svg+xml": [".svg"],
                    "application/zip": [".zip"],
                    "application/x-7z-compressed": [".7z"],
                },
            },
        ],
    };
}
