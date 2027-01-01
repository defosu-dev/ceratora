import { applyRecipe, changeOutput, DEFAULT_SETTINGS, getEncodeOptions, getOutput, readRecipes, type SavedRecipe } from "@/lib/image/settings";
import { describe, expect, it } from "vitest";

const shop: SavedRecipe = { ...getOutput(DEFAULT_SETTINGS), id: "my-1", name: "Shop", format: "avif", maxKB: 120, maxWidth: 1600 };

describe("saved recipes", () => {
    it("apply every value and notice a change", () => {
        const settings = applyRecipe(DEFAULT_SETTINGS, "my-1", [shop]);
        expect(settings).toMatchObject({ recipe: "my-1", format: "avif", maxKB: 120, maxWidth: 1600 });
        expect(settings).not.toHaveProperty("id");
        expect(changeOutput(settings, { maxKB: 120 }, [shop]).recipe).toBe("my-1");
        expect(changeOutput(settings, { maxKB: 90 }, [shop]).recipe).toBe("custom");
    });

    it("keep the values when a recipe is gone", () => {
        const settings = applyRecipe(DEFAULT_SETTINGS, "my-1", [shop]);
        expect(applyRecipe(settings, "my-1", [])).toEqual({ ...settings, recipe: "custom" });
    });

    it("leave harder PNG packing alone in built-in recipes", () => {
        const settings = changeOutput(applyRecipe(DEFAULT_SETTINGS, "lossless", []), { squeeze: true }, []);
        expect(settings.recipe).toBe("lossless");
        expect(getEncodeOptions(settings).squeeze).toBe(true);
        expect(getEncodeOptions({ ...settings, format: "webp" }).squeeze).toBe(false);
    });

    it("drop damaged entries", () => {
        expect(readRecipes([shop, null, { ...shop, format: "tiff" }, { ...shop, name: "" }, { ...shop, maxKB: "a" }, { id: "web", name: "x" }])).toEqual([shop]);
        expect(readRecipes("nonsense")).toEqual([]);
    });
});
