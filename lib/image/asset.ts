// lib/image/asset.ts

/** Workers start from a blob: address, so file addresses need the site's. */
export const getAssetUrl = (url: URL) => new URL(url.href, self.location.origin).href;
