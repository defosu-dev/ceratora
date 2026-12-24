import { searchQuality } from "@/lib/image/encode";
import { fitWithin } from "@/lib/image/geometry";
import { getOutputNames, getUniqueName, type NameSettings, type NameSource } from "@/lib/image/names";
import { describe, expect, it } from "vitest";

const source = (id: string, originalName: string, extra: Partial<NameSource> = {}): NameSource => ({
    id,
    originalName,
    folder: "",
    ...extra,
});
const names = (sources: NameSource[], settings: Partial<NameSettings> = {}) =>
    [...getOutputNames(sources, { prefix: "", suffix: "", tidy: false, ...settings }, "webp").values()].map(
        ({ full }) => full,
    );

describe("output names", () => {
    it("changes the extension and adds a prefix and suffix", () => {
        expect(names([source("a", "My photo.JPG")], { prefix: "shop-", suffix: "-small" })).toEqual([
            "shop-My photo-small.webp",
        ]);
    });

    it("marks names that repeat in the same folder", () => {
        const sources = [source("a", "one.png"), source("b", "One.jpg"), source("c", "one.gif", { folder: "sub" })];
        const result = getOutputNames(sources, { prefix: "", suffix: "", tidy: false }, "webp");
        expect(sources.map(({ id }) => result.get(id)?.duplicate)).toEqual([false, true, false]);
    });

    it("gives a repeated name a free number", () => {
        const taken = ["one.webp", "one-2.webp"];
        expect(getUniqueName("one.webp", (name) => taken.includes(name))).toBe("one-3.webp");
        expect(getUniqueName("two.webp", (name) => taken.includes(name))).toBe("two.webp");
    });

    it("prefers a typed name", () => {
        expect(names([source("a", "IMG_001.jpg", { customName: "cover" })])).toEqual(["cover.webp"]);
    });
});

describe("fitWithin", () => {
    it("keeps the proportions and never enlarges", () => {
        expect(fitWithin({ width: 4000, height: 3000 }, 1080)).toEqual({ width: 1080, height: 810 });
        expect(fitWithin({ width: 4000, height: 3000 }, 1080, 600)).toEqual({ width: 800, height: 600 });
        expect(fitWithin({ width: 200, height: 100 }, 1080)).toEqual({ width: 200, height: 100 });
    });
});

describe("searchQuality", () => {
    /** A file that takes 10 bytes for each step of quality. */
    const encode = async (quality: number) => ({ quality, blob: { size: quality * 10 } });

    it("finds a quality close to the limit and never above it", async () => {
        const { best, fits } = await searchQuality(encode, 605, 95);
        expect(fits).toBe(true);
        expect(best.blob.size).toBeLessThanOrEqual(605);
        expect(best.quality).toBeGreaterThanOrEqual(55);
    });

    it("says when even the lowest quality is too big", async () => {
        expect((await searchQuality(encode, 1, 95)).fits).toBe(false);
    });
});
