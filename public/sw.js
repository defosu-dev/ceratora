const CACHE_PREFIX = "ceratora-";
const CACHE_VERSION = "v1";
const STATIC_CACHE = `${CACHE_PREFIX}static-${CACHE_VERSION}`;
const PAGE_CACHE = `${CACHE_PREFIX}pages-${CACHE_VERSION}`;
const RSC_CACHE = `${CACHE_PREFIX}rsc-${CACHE_VERSION}`;
const ACTIVE_CACHES = new Set([STATIC_CACHE, PAGE_CACHE, RSC_CACHE]);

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

const WARM_PAGES = ["/en", "/en/image-tools", "/uk", "/uk/image-tools"];

const STATIC_PUBLIC_PREFIXES = ["/icons/", "/libarchive/"];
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

            if (!IS_DEV) {
                const pageCache = await caches.open(PAGE_CACHE);
                await Promise.allSettled(
                    WARM_PAGES.map(async (url) => {
                        const res = await fetch(url, { cache: "no-cache" });
                        if (res.ok && !res.redirected && res.type === "basic") {
                            await pageCache.put(url, res);
                        }
                    }),
                );
            }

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
});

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

        if (url.pathname === "/") {
            for (const candidate of ["/en", "/uk", "/ru"]) {
                const localeMatch = await pageCache.match(candidate);
                if (localeMatch) return localeMatch;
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

self.addEventListener("fetch", (event) => {
    const { request } = event;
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
