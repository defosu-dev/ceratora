// lib/files.ts

export function downloadBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Some browsers start the download after the click handler returns.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const downloadText = (text: string, name: string, type = "text/plain") =>
    downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), name);

export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${Math.round(bytes)} B`;
    const kb = bytes / 1024;
    if (kb < 1000) return `${kb.toFixed(1)} KB`;
    const mb = kb / 1024;
    return mb < 1000 ? `${mb.toFixed(1)} MB` : `${(mb / 1024).toFixed(2)} GB`;
}

/** Change from one size to another in whole percent; negative is smaller. */
export const getChange = (before: number, after: number) =>
    before > 0 ? Math.round(((after - before) / before) * 100) : 0;

/** −70%, +12% or 0%, with a real minus sign. */
export const formatChange = (percent: number) =>
    percent < 0 ? `−${-percent}%` : percent > 0 ? `+${percent}%` : "0%";
