// lib/code/color.ts

/** Channels from 0 to 1. */
export interface Color {
    r: number;
    g: number;
    b: number;
    a: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const readNumber = (text: string, percentOf: number) =>
    text === "none" ? 0 : text.endsWith("%") ? (parseFloat(text) / 100) * percentOf : parseFloat(text);

const readAngle = (text: string) =>
    text === "none" ? 0
    : text.endsWith("turn") ? parseFloat(text) * 360
    : text.endsWith("grad") ? parseFloat(text) * 0.9
    : text.endsWith("rad") ? (parseFloat(text) * 180) / Math.PI
    : parseFloat(text);

const NAMES: Record<string, string> = {
    black: "000000", white: "ffffff", red: "ff0000", green: "008000", blue: "0000ff",
    yellow: "ffff00", orange: "ffa500", purple: "800080", pink: "ffc0cb", gray: "808080",
    grey: "808080", brown: "a52a2a", cyan: "00ffff", magenta: "ff00ff", lime: "00ff00",
    navy: "000080", teal: "008080", olive: "808000", maroon: "800000", silver: "c0c0c0",
    gold: "ffd700", tomato: "ff6347", coral: "ff7f50", salmon: "fa8072", indigo: "4b0082",
    violet: "ee82ee", turquoise: "40e0d0", crimson: "dc143c", rebeccapurple: "663399",
};

export function parseColor(input: string): Color | null {
    const text = input.trim().toLowerCase().replace(/;$/, "");
    const hex = NAMES[text] ?? /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.exec(text)?.[1];
    if (hex) {
        const full = hex.length <= 4 ? hex.replace(/./g, "$&$&") : hex;
        const [r, g, b, a = 255] = full.match(/../g)!.map((pair) => parseInt(pair, 16));
        return { r: r / 255, g: g / 255, b: b / 255, a: a / 255 };
    }
    const call = /^(rgb|hsl|oklch|oklab)a?\(([^()]*)\)$/.exec(text);
    if (!call) return null;
    const parts = call[2].trim().split(/[\s,/]+/);
    if (parts.length < 3 || parts.length > 4 || parts.some((part) => part !== "none" && Number.isNaN(parseFloat(part)))) return null;
    const [x, y, z, alpha = "1"] = parts;
    const a = clamp(readNumber(alpha, 1));
    switch (call[1]) {
        case "rgb":
            return {
                r: clamp(readNumber(x, 255) / 255),
                g: clamp(readNumber(y, 255) / 255),
                b: clamp(readNumber(z, 255) / 255),
                a,
            };
        case "hsl":
            return { ...hslToRgb(readAngle(x), clamp(parseFloat(y) / 100), clamp(parseFloat(z) / 100)), a };
        case "oklch": {
            const chroma = readNumber(y, 0.4);
            const hue = (readAngle(z) * Math.PI) / 180;
            return { ...oklabToRgb(readNumber(x, 1), chroma * Math.cos(hue), chroma * Math.sin(hue)), a };
        }
        default:
            return { ...oklabToRgb(readNumber(x, 1), readNumber(y, 0.4), readNumber(z, 0.4)), a };
    }
}

function hslToRgb(hue: number, s: number, l: number) {
    const channel = (n: number) => {
        const k = (((n + hue / 30) % 12) + 12) % 12;
        return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    };
    return { r: channel(0), g: channel(8), b: channel(4) };
}

function rgbToHsl({ r, g, b }: Color) {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const l = (max + min) / 2;
    if (delta === 0) return { h: 0, s: 0, l };
    const h =
        max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    return { h: h * 60, s: delta / (1 - Math.abs(2 * l - 1)), l };
}

const toLinear = (value: number) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const toGamma = (value: number) =>
    value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;

function oklabToLinear(lightness: number, a: number, b: number) {
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];
}

/** Lowers the chroma until the colour fits the screen range. */
function oklabToRgb(lightness: number, a: number, b: number) {
    const fits = (scale: number) =>
        oklabToLinear(lightness, a * scale, b * scale).every((value) => value >= -0.0005 && value <= 1.0005);
    let scale = 1;
    if (!fits(1)) {
        let low = 0;
        let high = 1;
        for (let i = 0; i < 20; i++) {
            const middle = (low + high) / 2;
            if (fits(middle)) low = middle;
            else high = middle;
        }
        scale = low;
    }
    const [r, g, blue] = oklabToLinear(lightness, a * scale, b * scale).map((value) => clamp(toGamma(clamp(value))));
    return { r, g, b: blue };
}

function rgbToOklch(color: Color) {
    const [r, g, b] = [color.r, color.g, color.b].map(toLinear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const x = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const y = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    const c = Math.hypot(x, y);
    return { l: lightness, c, h: c < 0.0005 ? 0 : ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360 };
}

const round = (value: number, digits = 0) => Number(value.toFixed(digits));

export function toHex({ r, g, b, a }: Color): string {
    const pair = (value: number) => Math.round(value * 255).toString(16).padStart(2, "0");
    return `#${pair(r)}${pair(g)}${pair(b)}${a < 1 ? pair(a) : ""}`;
}

export function formatColor(color: Color) {
    const alpha = color.a < 1 ? ` / ${round(color.a, 2)}` : "";
    const { h, s, l } = rgbToHsl(color);
    const ok = rgbToOklch(color);
    return {
        hex: toHex(color),
        rgb: `rgb(${[color.r, color.g, color.b].map((value) => Math.round(value * 255)).join(" ")}${alpha})`,
        hsl: `hsl(${round(h)} ${round(s * 100)}% ${round(l * 100)}%${alpha})`,
        oklch: `oklch(${round(ok.l * 100, 1)}% ${round(ok.c, 3)} ${round(ok.h, 1)}${alpha})`,
    };
}

export const getLuminance = ({ r, g, b }: Color) =>
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

/** WCAG contrast from 1 to 21. */
export function getContrast(first: Color, second: Color): number {
    const [low, high] = [getLuminance(first), getLuminance(second)].sort((a, b) => a - b);
    return (high + 0.05) / (low + 0.05);
}

const SHADES: [name: number, lightness: number, chroma: number][] = [
    [50, 0.975, 0.12], [100, 0.945, 0.25], [200, 0.89, 0.48], [300, 0.82, 0.72], [400, 0.74, 0.92],
    [500, 0.66, 1], [600, 0.57, 0.98], [700, 0.48, 0.85], [800, 0.4, 0.68], [900, 0.33, 0.52], [950, 0.24, 0.38],
];

/** A scale of lighter and darker colours of the same hue. */
export function getShades(color: Color): { name: number; hex: string }[] {
    const { c, h } = rgbToOklch(color);
    const hue = (h * Math.PI) / 180;
    return SHADES.map(([name, lightness, scale]) => {
        const chroma = c * scale;
        return {
            name,
            hex: toHex({ ...oklabToRgb(lightness, chroma * Math.cos(hue), chroma * Math.sin(hue)), a: 1 }),
        };
    });
}
