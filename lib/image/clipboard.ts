// lib/image/clipboard.ts

/** The parts of DataTransfer that paste and drop handlers read. */
interface TransferLike {
    items?: ArrayLike<{ kind: string; getAsFile(): File | null }>;
    files?: ArrayLike<File>;
}

/**
 * Files from a paste or a drop. `items` and `files` describe the same data:
 * each call returns new File objects, and a pasted screenshot gets the current
 * time as its modification date in each of them. So one list is read, never
 * both, or the same image would be added twice.
 */
export function getTransferFiles(data: TransferLike | null): File[] {
    if (!data) return [];
    const fromItems = Array.from(data.items ?? [])
        .filter((item) => item.kind === "file")
        .map((item) => item.getAsFile())
        .filter((file): file is File => file !== null);
    return fromItems.length > 0 ? fromItems : Array.from(data.files ?? []);
}
