import { describe, expect, it } from "vitest";
import { getFittingSide } from "@/lib/image/geometry";
import { getHalvingSteps, lanczosResize } from "@/lib/image/resize";

const size = (width: number, height: number) => ({ width, height });

function solid(width: number, height: number, rgba: number[]) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < data.length; i++) data[i] = rgba[i % 4];
    return data;
}

describe("getHalvingSteps", () => {
    it("halves large images until the Lanczos step can finish", () => {
        expect(getHalvingSteps(size(4000, 3000), size(400, 300))).toEqual([
            size(2000, 1500),
            size(1000, 750),
        ]);
    });

    it("skips halving for small reductions", () => {
        expect(getHalvingSteps(size(1000, 800), size(700, 560))).toEqual([]);
    });
});

describe("lanczosResize", () => {
    it("keeps a flat colour exactly", () => {
        const out = lanczosResize(
            solid(64, 48, [200, 100, 50, 255]),
            size(64, 48),
            size(17, 11),
        );
        expect(Array.from(out.slice(0, 4))).toEqual([200, 100, 50, 255]);
        expect(new Set(out).size).toBe(4);
    });

    it("averages fine detail instead of picking single pixels", () => {
        // One white column in every four: naive sampling gives noise.
        const data = solid(256, 16, [0, 0, 0, 255]);
        for (let i = 0; i < data.length; i += 16) {
            data[i] = data[i + 1] = data[i + 2] = 255;
        }
        const out = lanczosResize(data, size(256, 16), size(32, 2));
        const reds = Array.from(out).filter((_, i) => i % 4 === 0);
        const middle = reds.slice(4, 28);
        expect(Math.max(...middle) - Math.min(...middle)).toBeLessThan(4);
        expect(middle[0]).toBeGreaterThan(55);
        expect(middle[0]).toBeLessThan(72);
    });

    it("does not bleed the colour of transparent pixels", () => {
        const data = solid(16, 16, [255, 0, 0, 255]);
        for (let y = 0; y < 16; y++) {
            for (let x = 8; x < 16; x++) {
                data.set([0, 255, 0, 0], (y * 16 + x) * 4);
            }
        }
        const out = lanczosResize(data, size(16, 16), size(5, 5));
        for (let i = 0; i < out.length; i += 4) {
            if (out[i + 3] > 8) expect(out[i + 1]).toBeLessThan(3);
        }
    });
});

describe("getFittingSide", () => {
    const image = (width: number, height: number, bytes: number) => ({ width, height, blob: { size: bytes } as Blob });
    it("gives a smaller side for a file over the limit", () => {
        const side = getFittingSide(image(2048, 1024, 141_800), 35_840);
        expect(side).toBeGreaterThan(900);
        expect(side).toBeLessThan(1200);
        expect(side % 10).toBe(0);
    });
    it("never enlarges and never goes to zero", () => {
        expect(getFittingSide(image(500, 800, 10), 35_840)).toBe(800);
        expect(getFittingSide(image(20, 20, 1e9), 1000)).toBe(10);
    });
});
