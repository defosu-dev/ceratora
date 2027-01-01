// lib/image/shared.ts

/** Written by the service worker; see takeShared in public/sw.js. */
const CACHE = "ceratora-shared";

/** Files shared to the installed app. Each is returned only once. */
export async function takeSharedFiles(): Promise<File[]> {
    try {
        if (!("caches" in window) || !(await caches.has(CACHE))) return [];
        const cache = await caches.open(CACHE);
        const requests = await cache.keys();
        const files = await Promise.all(
            requests.map(async (request) => {
                const blob = await (await cache.match(request))!.blob();
                const name = decodeURIComponent(new URL(request.url).pathname.split("/").pop()!);
                return new File([blob], name, { type: blob.type });
            }),
        );
        await caches.delete(CACHE);
        return files;
    } catch {
        // Storage can be turned off; then nothing was shared either.
        return [];
    }
}
