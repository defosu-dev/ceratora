import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
    return {
        id: "/",
        name: "Ceratora - Image Processing Tools",
        short_name: "Ceratora",
        description:
            "Convert, compress and edit images directly in your browser",
        start_url: "/",
        scope: "/",
        display: "standalone",
        display_override: ["standalone", "minimal-ui"],
        orientation: "any",
        background_color: "#141919",
        theme_color: "#141919",
        categories: ["photo", "utilities", "productivity"],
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
        shortcuts: [
            {
                name: "Image Processing",
                short_name: "Image Tools",
                description:
                    "Convert, compress, crop and edit images directly in your browser",
                url: "/en/image-tools",
                icons: [
                    {
                        src: "/icons/icon-192x192.png",
                        sizes: "192x192",
                        type: "image/png",
                    },
                ],
            },
        ],
        file_handlers: [
            {
                action: "/en/image-tools",
                accept: {
                    "image/png": [".png"],
                    "image/jpeg": [".jpg", ".jpeg"],
                    "image/webp": [".webp"],
                    "image/gif": [".gif"],
                    "image/bmp": [".bmp"],
                    "image/avif": [".avif"],
                    "application/zip": [".zip"],
                    "application/x-7z-compressed": [".7z"],
                },
            },
        ],
    };
}
