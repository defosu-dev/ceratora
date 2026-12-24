import {
    type Entry,
    type Estimate,
    getCurrentEstimate,
    hasFailed,
} from "@/lib/image/store";
import type { BatchSettings } from "@/lib/image/settings";

/**
 * Sizes before and after; `after` is null until every file is known. Files
 * that failed are left out.
 */
export function getTotals(
    entries: Entry[],
    settings: BatchSettings,
    estimates: Record<string, Estimate>,
) {
    const included = entries.filter(
        (entry) => !hasFailed(entry, settings, estimates),
    );
    const images = included.map((entry) =>
        getCurrentEstimate(entry, settings, estimates),
    );
    return {
        before: included.reduce((sum, entry) => sum + entry.file.size, 0),
        after: images.length > 0 && images.every((image) => image !== null)
            ? images.reduce((sum, image) => sum + image!.blob.size, 0)
            : null,
        files: included,
        images,
    };
}
