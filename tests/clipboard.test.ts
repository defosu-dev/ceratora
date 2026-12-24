import { describe, expect, it } from "vitest";
import { getTransferFiles } from "@/lib/image/clipboard";

/** Like a browser: every read makes a new File dated "now". */
let clock = 1;
const screenshot = () =>
    new File(["pixels"], "image.png", {
        type: "image/png",
        lastModified: clock++,
    });

describe("getTransferFiles", () => {
    it("adds a pasted image once although both lists contain it", () => {
        const files = getTransferFiles({
            items: [
                { kind: "string", getAsFile: () => null },
                { kind: "file", getAsFile: screenshot },
            ],
            files: [screenshot()],
        });
        expect(files).toHaveLength(1);
    });

    it("keeps different files with the same name", () => {
        const files = getTransferFiles({
            items: [
                { kind: "file", getAsFile: screenshot },
                { kind: "file", getAsFile: screenshot },
            ],
        });
        expect(files).toHaveLength(2);
    });

    it("falls back to the file list", () => {
        expect(getTransferFiles({ files: [screenshot()] })).toHaveLength(1);
        expect(getTransferFiles(null)).toEqual([]);
    });
});
