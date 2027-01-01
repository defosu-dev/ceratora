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
    [...getOutputNames(sources, { name: "", prefix: "", suffix: "", tidy: false, ...settings }, "webp").values()].map(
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
        const result = getOutputNames(sources, { name: "", prefix: "", suffix: "", tidy: false }, "webp");
        expect(sources.map(({ id }) => result.get(id)?.duplicate)).toEqual([false, true, false]);
    });

    it("gives a repeated name a free number", () => {
        const taken = ["one.webp", "one-2.webp"];
        expect(getUniqueName("one.webp", (name) => taken.includes(name))).toBe("one-3.webp");
        expect(getUniqueName("two.webp", (name) => taken.includes(name))).toBe("two.webp");
    });

    it("gives all files one name with numbers", () => {
        const sources = [
            source("a", "IMG_1.jpg"),
            source("b", "IMG_2.jpg", { customName: "cover" }),
            source("c", "IMG_3.jpg"),
            source("d", "IMG_4.jpg", { skipped: true }),
        ];
        expect(names(sources, { name: "sea" })).toEqual(["sea-1.webp", "cover.webp", "sea-2.webp", "IMG_4.webp"]);
        expect(names([sources[0]], { name: " sea " })).toEqual(["sea.webp"]);
        expect(names(Array.from({ length: 10 }, (_, i) => source(`${i}`, "x.png")), { name: "sea" })[0]).toBe("sea-01.webp");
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

    it("needs few tries for sizes that grow like those of photos", async () => {
        for (const limit of [20_000, 35_840, 100_000, 300_000]) {
            let tries = 0;
            const photo = async (quality: number) => {
                tries++;
                return { quality, blob: { size: Math.round(9000 * Math.exp(0.022 * quality + 0.00022 * quality ** 2)) } };
            };
            const { best, fits } = await searchQuality(photo, limit, 95);
            expect(fits).toBe(true);
            expect(best.blob.size).toBeLessThanOrEqual(limit);
            expect((await photo(best.quality + 2)).blob.size).toBeGreaterThan(limit);
            expect(tries).toBeLessThanOrEqual(7);
        }
    });
});
