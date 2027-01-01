// lib/image/import.ts
//
// Collects image files from dropped folders, archives and the clipboard.

import JSZip from "jszip";
import { downloadBlob } from "../files";
import { getTransferFiles } from "./clipboard";
import { getUniqueName } from "./names";

export interface IncomingFile {
    file: File;
    /** Folder path without slashes at the ends, "" for the root. */
    folder: string;
}

const ARCHIVE =
    /\.(zip|7z|rar|tar|tar\.(gz|bz2|xz)|tgz|tbz2|txz|cbz|cbr|gz|bz2|xz)$/i;
const IMAGE = /\.(png|jpe?g|jfif|webp|gif|bmp|svg|avif|ico|tiff?|hei[cf])$/i;
const JUNK = /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|\._[^/]*)(\/|$)/;

export const ACCEPT =
    "image/*,.svg,.avif,.heic,.heif,.zip,.7z,.rar,.tar,.gz,.tgz,.bz2,.xz,.cbz,.cbr";

const MIME: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    jfif: "image/jpeg",
    svg: "image/svg+xml",
    ico: "image/x-icon",
    tif: "image/tiff",
};

function getMimeType(name: string) {
    const extension = name.split(".").pop()?.toLowerCase() ?? "";
    return MIME[extension] ?? `image/${extension}`;
}

export const isArchive = (file: File) =>
    ARCHIVE.test(file.name) ||
    /zip|x-7z|x-rar|x-tar/.test(file.type);

export const isImage = (name: string, type = "") =>
    type.startsWith("image/") || IMAGE.test(name);

const trimSlashes = (path: string) => path.replace(/^\/+|\/+$/g, "");

function toImage(blob: Blob, path: string): IncomingFile {
    const parts = path.split("/");
    const name = parts.pop()!;
    return {
        file: new File([blob], name, { type: getMimeType(name) }),
        folder: trimSlashes(parts.join("/")),
    };
}

async function readWithLibarchive(file: File): Promise<IncomingFile[]> {
    const { Archive } = await import("libarchive.js");
    Archive.init({ workerUrl: "/libarchive/worker-bundle.js" });
    const archive = await Archive.open(file);
    try {
        const images: IncomingFile[] = [];
        for (const entry of await archive.getFilesArray()) {
            const path = `${entry.path ?? ""}${entry.file.name}`;
            if (JUNK.test(path) || !isImage(path)) continue;
            images.push(toImage(await entry.file.extract(), path));
        }
        return images;
    } finally {
        await archive.close();
    }
}

async function readWithJsZip(file: File): Promise<IncomingFile[]> {
    const zip = await JSZip.loadAsync(file);
    const entries = Object.values(zip.files).filter(
        (entry) =>
            !entry.dir && !JUNK.test(entry.name) && isImage(entry.name),
    );
    return Promise.all(
        entries.map(async (entry) =>
            toImage(await entry.async("blob"), entry.name),
        ),
    );
}

/** Images inside an archive, with their folders. */
export async function readArchive(file: File): Promise<IncomingFile[]> {
    try {
        const images = await readWithLibarchive(file);
        if (images.length > 0) return images;
    } catch (error) {
        console.warn("[archive] libarchive failed:", error);
    }
    // Zip also has a reader that needs no WebAssembly.
    if (!/\.(zip|cbz)$/i.test(file.name) && !file.type.includes("zip")) {
        return [];
    }
    return readWithJsZip(file).catch(() => []);
}

async function readEntry(
    entry: FileSystemEntry,
    folder: string,
): Promise<IncomingFile[]> {
    if (entry.isFile) {
        const file = await new Promise<File>((resolve, reject) =>
            (entry as FileSystemFileEntry).file(resolve, reject),
        );
        return JUNK.test(file.name) ? [] : [{ file, folder }];
    }
    const reader = (entry as FileSystemDirectoryEntry).createReader();
    const inner = folder ? `${folder}/${entry.name}` : entry.name;
    const files: IncomingFile[] = [];
    for (;;) {
        // Returns at most 100 entries per call, and none at the end.
        const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
            reader.readEntries(resolve, reject),
        );
        if (batch.length === 0) return files;
        for (const child of batch) {
            files.push(...(await readEntry(child, inner)));
        }
    }
}

/** Dropped files, looking inside dropped folders. */
export function readTransfer(data: DataTransfer): Promise<IncomingFile[]> {
    // The list is emptied once the event handler returns, so read it now.
    const entries = Array.from(data.items ?? [])
        .filter((item) => item.kind === "file")
        .map((item) => item.webkitGetAsEntry?.() ?? null)
        .filter((entry): entry is FileSystemEntry => entry !== null);
    if (!entries.some((entry) => entry.isDirectory)) {
        return Promise.resolve(toIncoming(getTransferFiles(data)));
    }
    return Promise.all(entries.map((entry) => readEntry(entry, ""))).then(
        (lists) => lists.flat(),
    );
}

export const toIncoming = (files: Iterable<File>): IncomingFile[] =>
    Array.from(files, (file) => ({
        file,
        folder: trimSlashes(
            file.webkitRelativePath.split("/").slice(0, -1).join("/"),
        ),
    }));

export async function downloadZip(
    files: { name: string; folder: string; blob: Blob }[],
    zipName: string,
    keepFolders: boolean,
) {
    const zip = new JSZip();
    const taken = new Set<string>();
    for (const { name, folder, blob } of files) {
        const path = keepFolders && folder ? `${folder}/${name}` : name;
        const unique = getUniqueName(path, (other) =>
            taken.has(other.toLowerCase()),
        );
        taken.add(unique.toLowerCase());
        zip.file(unique, blob);
    }
    // Images are already compressed, so just store them.
    downloadBlob(
        await zip.generateAsync({ type: "blob", compression: "STORE" }),
        zipName,
    );
}
