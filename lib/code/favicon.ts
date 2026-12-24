// lib/code/favicon.ts

import { type Artwork, drawArtwork, drawIco } from "./raster";
import { getSvgBlob } from "./svg";

export const ICO_SIZES = [16, 32, 48];

export interface FaviconOptions {
    /** Behind the icons of installed apps, which can't be transparent. */
    background: string;
    /** Whether browser tab icons get the background too. */
    fillTabs: boolean;
    /** Space around the drawing in app icons, 0–0.4. */
    padding: number;
    appName: string;
    themeColor: string;
    manifest: boolean;
}

export interface PackFile {
    name: string;
    blob: Blob;
}

/** The circle that Android always shows has 80% of the width. */
export const SAFE_ZONE = 0.8;

const drawPng = async (artwork: Artwork, size: number, padding: number, background: string | null) =>
    (await drawArtwork(artwork, { width: size, height: size, padding, background, tint: null })).convertToBlob();

export const drawTabIcon = (artwork: Artwork, size: number, options: FaviconOptions) =>
    drawPng(artwork, size, 0, options.fillTabs ? options.background : null);

export const drawAppIcon = (artwork: Artwork, size: number, options: FaviconOptions) =>
    drawPng(artwork, size, options.padding, options.background);

export const drawFaviconIco = (artwork: Artwork, options: FaviconOptions) =>
    drawIco(artwork, ICO_SIZES, {
        padding: 0,
        background: options.fillTabs ? options.background : null,
        tint: null,
    });

export function getManifest(options: FaviconOptions): string {
    const icon = (size: number, purpose: string) => ({
        src: `/icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: "image/png",
        purpose,
    });
    return JSON.stringify(
        {
            name: options.appName,
            short_name: options.appName,
            start_url: "/",
            display: "standalone",
            theme_color: options.themeColor,
            background_color: options.background,
            icons: [icon(192, "any"), icon(512, "any"), icon(512, "maskable")],
        },
        null,
        2,
    );
}

export function getHeadCode(options: FaviconOptions, hasSvg: boolean, comment: string): string {
    return [
        `<!-- ${comment} -->`,
        '<link rel="icon" href="/favicon.ico" sizes="32x32">',
        hasSvg && '<link rel="icon" href="/icon.svg" type="image/svg+xml">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
        options.manifest && '<link rel="manifest" href="/site.webmanifest">',
        `<meta name="theme-color" content="${options.themeColor}">`,
    ]
        .filter(Boolean)
        .join("\n");
}

export async function buildPack(artwork: Artwork, options: FaviconOptions): Promise<PackFile[]> {
    // An SVG tab icon can't take the background, so it's left out then.
    const hasSvg = "svg" in artwork && !options.fillTabs;
    const files: (PackFile | false)[] = await Promise.all([
        drawFaviconIco(artwork, options).then((blob) => ({ name: "favicon.ico", blob })),
        hasSvg && { name: "icon.svg", blob: getSvgBlob(artwork.svg) },
        drawAppIcon(artwork, 180, options).then((blob) => ({ name: "apple-touch-icon.png", blob })),
        ...(options.manifest
            ? [
                  ...[192, 512].map((size) =>
                      drawAppIcon(artwork, size, options).then((blob) => ({ name: `icon-${size}.png`, blob })),
                  ),
                  {
                      name: "site.webmanifest",
                      blob: new Blob([getManifest(options)], { type: "application/manifest+json" }),
                  },
              ]
            : []),
    ]);
    return files.filter((file) => file !== false);
}

export async function zipPack(files: PackFile[]): Promise<Blob> {
    const { default: JSZip } = await import("jszip");
    const zip = new JSZip();
    for (const { name, blob } of files) zip.file(name, blob);
    return zip.generateAsync({ type: "blob", compression: "DEFLATE" });
}
