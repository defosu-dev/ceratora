// lib/image/resize.ts
//
// High-quality downscaling that looks the same in every browser.
//
// A single canvas drawImage() samples only a few source pixels per output
// pixel, so a large photo reduced many times over comes out grainy, and
// `imageSmoothingQuality` is not honoured everywhere. Instead the image is
// halved on a canvas while it is far from the target (each half averages
// every pixel), and the last step uses a Lanczos filter.

type Drawable = ImageBitmap | OffscreenCanvas;

export interface Area {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Size {
    width: number;
    height: number;
}

/** The Lanczos step starts from an image at least this many times larger. */
const FINAL_RATIO = 2;
const LANCZOS_RADIUS = 3;
/** Fixed-point scale of the intermediate Int16 buffer (keeps overshoot). */
const PRECISION = 64;

/** Sizes to halve through before the final filter (possibly none). */
export function getHalvingSteps(from: Size, to: Size): Size[] {
    const steps: Size[] = [];
    let { width, height } = from;
    for (;;) {
        const w = width / 2 >= to.width * FINAL_RATIO ? width / 2 : width;
        const h = height / 2 >= to.height * FINAL_RATIO ? height / 2 : height;
        if (w === width && h === height) return steps;
        width = Math.ceil(w);
        height = Math.ceil(h);
        steps.push({ width, height });
    }
}

const sinc = (x: number) =>
    x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
const lanczos = (x: number) =>
    Math.abs(x) >= LANCZOS_RADIUS ? 0 : sinc(x) * sinc(x / LANCZOS_RADIUS);

/** For each output pixel: the first input pixel and the input weights. */
function getWeights(from: number, to: number) {
    const scale = from / to;
    const filterScale = Math.max(1, scale);
    const support = LANCZOS_RADIUS * filterScale;
    return Array.from({ length: to }, (_, i) => {
        const center = (i + 0.5) * scale - 0.5;
        const start = Math.max(0, Math.ceil(center - support));
        const end = Math.min(from - 1, Math.floor(center + support));
        const weights = new Float32Array(end - start + 1);
        let sum = 0;
        for (let j = start; j <= end; j++) {
            const weight = lanczos((j - center) / filterScale);
            weights[j - start] = weight;
            sum += weight;
        }
        for (let j = 0; j < weights.length; j++) weights[j] /= sum;
        return { start, weights };
    });
}

/** Lanczos resize of RGBA pixels. Colours are weighted by their alpha. */
export function lanczosResize(
    src: Uint8ClampedArray,
    from: Size,
    to: Size,
): Uint8ClampedArray<ArrayBuffer> {
    const rows = new Int16Array(to.width * from.height * 4);
    const columns = getWeights(from.width, to.width);
    for (let y = 0; y < from.height; y++) {
        const rowStart = y * from.width * 4;
        let out = y * to.width * 4;
        for (let x = 0; x < to.width; x++) {
            const { start, weights } = columns[x];
            let r = 0;
            let g = 0;
            let b = 0;
            let a = 0;
            let i = rowStart + start * 4;
            for (let k = 0; k < weights.length; k++, i += 4) {
                const alpha = src[i + 3];
                const weight = (weights[k] * alpha) / 255;
                r += src[i] * weight;
                g += src[i + 1] * weight;
                b += src[i + 2] * weight;
                a += weights[k] * alpha;
            }
            rows[out++] = Math.round(r * PRECISION);
            rows[out++] = Math.round(g * PRECISION);
            rows[out++] = Math.round(b * PRECISION);
            rows[out++] = Math.round(a * PRECISION);
        }
    }

    const result = new Uint8ClampedArray(to.width * to.height * 4);
    const stride = to.width * 4;
    const line = new Float32Array(stride);
    getWeights(from.height, to.height).forEach(({ start, weights }, y) => {
        line.fill(0);
        for (let k = 0; k < weights.length; k++) {
            const weight = weights[k] / PRECISION;
            const offset = (start + k) * stride;
            for (let i = 0; i < stride; i++) {
                line[i] += rows[offset + i] * weight;
            }
        }
        const out = y * stride;
        for (let i = 0; i < stride; i += 4) {
            const alpha = line[i + 3];
            const unmultiply = alpha > 0 ? 255 / Math.min(alpha, 255) : 0;
            result[out + i] = line[i] * unmultiply;
            result[out + i + 1] = line[i + 1] * unmultiply;
            result[out + i + 2] = line[i + 2] * unmultiply;
            result[out + i + 3] = alpha;
        }
    });
    return result;
}

function draw(source: Drawable, area: Area, size: Size): OffscreenCanvas {
    const canvas = new OffscreenCanvas(size.width, size.height);
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
        source,
        area.x,
        area.y,
        area.width,
        area.height,
        0,
        0,
        size.width,
        size.height,
    );
    return canvas;
}

/** Frees the pixel buffer right away: photos can take 100+ MB. */
export function releaseCanvas(canvas: OffscreenCanvas) {
    canvas.width = 0;
    canvas.height = 0;
}

/** Draws `area` of the source at `size`, without grain at any ratio. */
export function resample(
    source: Drawable,
    area: Area,
    size: Size,
): OffscreenCanvas {
    const isDownscale = size.width < area.width || size.height < area.height;
    if (!isDownscale) return draw(source, area, size);

    let canvas: OffscreenCanvas | null = null;
    for (const step of getHalvingSteps(area, size)) {
        const next: OffscreenCanvas = canvas
            ? draw(canvas, { x: 0, y: 0, width: canvas.width, height: canvas.height }, step)
            : draw(source, area, step);
        if (canvas) releaseCanvas(canvas);
        canvas = next;
    }
    canvas ??= draw(source, area, { width: area.width, height: area.height });

    const { width, height } = canvas;
    const pixels = canvas.getContext("2d")!.getImageData(0, 0, width, height);
    releaseCanvas(canvas);
    const resized = lanczosResize(pixels.data, { width, height }, size);
    const result = new OffscreenCanvas(size.width, size.height);
    result
        .getContext("2d")!
        .putImageData(new ImageData(resized, size.width, size.height), 0, 0);
    return result;
}
