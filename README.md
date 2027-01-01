# Ceratora

Image and code tools that work in the browser. Files are never uploaded.

- **Image tools:** open HEIC and other formats, convert to WebP, AVIF, PNG or JPEG, compress to a target size, crop and resize, rename, round corners, remove the background, draw, add text.
- **Code tools:** 15 tools (JSON, CSS, SVG, SQL, JWT, regex, favicon and others). Smart paste opens the one that fits.
- Installs as an app and works offline after the first visit.
- Ukrainian, English and Russian.

## Development

```bash
pnpm install
pnpm dev
```

Offline support works in a production build:

```bash
pnpm build
pnpm start
```

Checks:

```bash
pnpm test
pnpm lint
```

## Site address

Set the public address before the build. The sitemap, language links and social previews use it.

```bash
NEXT_PUBLIC_SITE_URL=https://example.com
```

On Vercel the production address is used when the variable is not set.

## Where things are

| Path | What it holds |
| --- | --- |
| `app/[locale]/(home)` | Home page |
| `app/[locale]/(tools)/image-tools` | Image tools interface |
| `app/[locale]/(tools)/code-tools` | Code tools interface, one file for each tool in `_tools` |
| `lib/image`, `lib/code` | The work itself, without interface |
| `lib/i18n` | All texts in three languages |
| `public/sw.js` | Offline support |
| `tests` | Unit tests |

## Image codecs

Loaded only when they are needed, as WebAssembly:

- [libheif-js](https://github.com/catdad-experiments/libheif-js) (LGPL-3.0, unmodified) opens HEIC where the browser can't.
- [@jsquash/avif](https://github.com/jamsinclair/jSquash) (Apache-2.0) saves AVIF.
- @jsquash/webp (Apache-2.0) saves WebP in Safari.
- @jsquash/oxipng (Apache-2.0) packs PNG tighter.
