const CACHE_PREFIX = "ceratora-";
const CACHE_VERSION = "v4";
const STATIC_CACHE = `${CACHE_PREFIX}static-${CACHE_VERSION}`;
const PAGE_CACHE = `${CACHE_PREFIX}pages-${CACHE_VERSION}`;
const RSC_CACHE = `${CACHE_PREFIX}rsc-${CACHE_VERSION}`;
/** Files shared from other apps, until the page takes them (lib/image/shared.ts). */
const SHARED_CACHE = `${CACHE_PREFIX}shared`;
const ACTIVE_CACHES = new Set([STATIC_CACHE, PAGE_CACHE, RSC_CACHE, SHARED_CACHE]);

const IS_DEV = new URL(self.location.href).searchParams.get("dev") === "1";

const PRECACHE_ASSETS = [
    "/offline.html",
    "/manifest.webmanifest",
    "/logo.svg",
    "/favicon.ico",
    "/icon.png",
    "/apple-icon.png",
    "/icons/icon-192x192.png",
    "/icons/icon-512x512.png",
    "/icons/icon-maskable-192x192.png",
    "/icons/icon-maskable-512x512.png",
    "/libarchive/libarchive.wasm",
    "/libarchive/worker-bundle.js",
    "/libarchive.wasm",
];

const LOCALES = ["en", "uk", "ru"];
const CODE_TOOLS = [
    "json", "css", "yaml", "sql", "base64", "url", "jwt", "hash", "regex",
    "diff", "case", "svg", "favicon", "color", "timestamp",
];
/** Saved for offline use, for the language that is open. */
const APP_PATHS = [
    "",
    "/image-tools",
    "/code-tools",
    ...CODE_TOOLS.map((tool) => `/code-tools/${tool}`),
];
const WARM_INTERVAL_MS = 24 * 60 * 60 * 1000;
/** Big modules are saved when they are first used instead. */
const BUILD_FILE = /static\/(?:chunks|media)\/[\w./~-]+?\.(?:js|mjs|css|woff2)/g;

const STATIC_PUBLIC_PREFIXES = ["/icons/", "/libarchive/", "/home/", "/samples/"];
const STATIC_PUBLIC_EXACT = new Set([
    "/offline.html",
    "/manifest.webmanifest",
    "/logo.svg",
    "/logo-icon.png",
    "/favicon.ico",
    "/icon.png",
    "/apple-icon.png",
    "/libarchive.wasm",
    "/og-image.webp",
]);

self.addEventListener("install", (event) => {
    event.waitUntil(
        (async () => {
            const staticCache = await caches.open(STATIC_CACHE);
            await Promise.allSettled(
                PRECACHE_ASSETS.map((url) => staticCache.add(url)),
            );

            if (!self.registration.active) {
                await self.skipWaiting();
            }
        })(),
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys();
            await Promise.all(
                keys
                    .filter(
                        (key) =>
                            key.startsWith(CACHE_PREFIX) &&
                            !ACTIVE_CACHES.has(key),
                    )
                    .map((key) => caches.delete(key)),
            );
            await self.clients.claim();
        })(),
    );
});

self.addEventListener("message", (event) => {
    if (event.data && event.data.type === "SKIP_WAITING") {
        self.skipWaiting();
    }
    if (event.data && event.data.type === "WARM" && !IS_DEV) {
        event.waitUntil(warm(event.data.locale));
    }
});

/** Saves a build file and every file it can load later. */
async function saveBuildFile(url, cache, seen) {
    if (seen.has(url)) return;
    seen.add(url);
    let response = await cache.match(url);
    if (!response) {
        response = await fetch(url);
        if (!response.ok) return;
        await cache.put(url, response.clone());
    }
    if (!/\.m?js$/.test(url)) return;
    const files = (await response.text()).match(BUILD_FILE) ?? [];
    for (const file of files) await saveBuildFile(`/_next/${file}`, cache, seen);
}

/** Saves all pages of a language with their code, so every tool opens offline. */
async function warm(locale) {
    if (!LOCALES.includes(locale)) return;
    const pageCache = await caches.open(PAGE_CACHE);
    const marker = `/__warm/${locale}`;
    const last = await pageCache.match(marker);
    if (last && Date.now() - Number(await last.text()) < WARM_INTERVAL_MS) return;

    const staticCache = await caches.open(STATIC_CACHE);
    const seen = new Set();
    try {
        for (const path of APP_PATHS) {
            const url = `/${locale}${path}`;
            const response = await fetch(url, { cache: "no-cache" });
            if (!response.ok || response.redirected) throw new Error(url);
            const html = await response.clone().text();
            for (const file of html.match(BUILD_FILE) ?? []) {
                await saveBuildFile(`/_next/${file}`, staticCache, seen);
            }
            // Last, so a saved page always has its code.
            await pageCache.put(url, response);
        }
        await pageCache.put(marker, new Response(String(Date.now())));
    } catch {
        // Offline or a new version is on its way: the next visit goes on.
    }
}

function isStaticPublicPath(pathname) {
    if (STATIC_PUBLIC_EXACT.has(pathname)) return true;
    return STATIC_PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

async function cacheFirst(request, cacheName) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok && response.type === "basic") {
        cache.put(request, response.clone());
    }
    return response;
}

async function staleWhileRevalidate(request, cacheName) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);

    const networkPromise = fetch(request)
        .then((response) => {
            if (response.ok && response.type === "basic") {
                cache.put(request, response.clone());
            }
            return response;
        })
        .catch(() => null);

    if (cached) return cached;
    const networkResponse = await networkPromise;
    if (networkResponse) return networkResponse;
    return new Response("Offline", { status: 503, statusText: "Offline" });
}

async function networkFirst(request, cacheName, ignoreSearch = false) {
    const cache = await caches.open(cacheName);
    try {
        const response = await fetch(request);
        if (response.ok && !response.redirected && response.type === "basic") {
            cache.put(request, response.clone());
        }
        return response;
    } catch {
        const cached = await cache.match(request, { ignoreSearch });
        if (cached) return cached;
        throw new Error("Network and cache unavailable");
    }
}

async function handleNavigation(request) {
    const url = new URL(request.url);
    const pageCache = await caches.open(PAGE_CACHE);

    try {
        const response = await fetch(request);
        if (response.type === "opaqueredirect") {
            return response;
        }
        if (response.ok && !response.redirected && response.type === "basic") {
            pageCache.put(request, response.clone());
        }
        return response;
    } catch {
        const cached = await pageCache.match(request, { ignoreSearch: true });
        if (cached) return cached;

        // Addresses without a language: the start page, shortcuts and files.
        if (!LOCALES.includes(url.pathname.split("/")[1])) {
            const path = url.pathname.replace(/\/$/, "");
            const preferred = self.navigator.languages.map((name) => name.slice(0, 2));
            for (const locale of [...preferred, ...LOCALES]) {
                const target = `/${locale}${path}`;
                if (await pageCache.match(target)) return Response.redirect(target);
            }
        }

        const offlineFallback = await caches.match("/offline.html");
        if (offlineFallback) return offlineFallback;

        return new Response("Offline", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
    }
}

/** Keeps shared files on the device and opens the image tools. */
async function takeShared(request) {
    try {
        const files = (await request.formData()).getAll("images").filter((item) => item instanceof File);
        await caches.delete(SHARED_CACHE);
        const cache = await caches.open(SHARED_CACHE);
        await Promise.all(
            files.map((file, i) =>
                cache.put(
                    `/__shared/${i}/${encodeURIComponent(file.name || "image")}`,
                    new Response(file, { headers: { "Content-Type": file.type } }),
                ),
            ),
        );
    } catch {
        // The page opens without them, and they can be added there.
    }
    return Response.redirect("/image-tools", 303);
}

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method === "POST" && new URL(request.url).pathname === "/share") {
        event.respondWith(takeShared(request));
        return;
    }
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    // Never intercept the service worker script itself.
    if (url.pathname === "/sw.js") return;

    if (request.mode === "navigate") {
        event.respondWith(handleNavigation(request));
        return;
    }

    const isRsc =
        request.headers.get("RSC") === "1" || url.searchParams.has("_rsc");
    if (isRsc) {
        event.respondWith(
            networkFirst(request, RSC_CACHE).catch(
                () =>
                    new Response("", {
                        status: 503,
                        statusText: "Offline",
                    }),
            ),
        );
        return;
    }

    if (url.pathname.startsWith("/_next/static/")) {
        if (IS_DEV) {
            event.respondWith(networkFirst(request, STATIC_CACHE));
        } else {
            event.respondWith(cacheFirst(request, STATIC_CACHE));
        }
        return;
    }

    if (isStaticPublicPath(url.pathname)) {
        event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
    }
});
