# Ceratora

![Ceratora image editor comparing a photo before and after compression](public/home/app-en-dark.webp)

Image and code tools that run in your browser. Your files are never uploaded.

[Open Ceratora](https://ceratora.vercel.app)

There is no account and no server for your files: your own device does all the work. Ceratora installs as an app, works offline after the first visit and speaks English, Ukrainian and Russian.

**Image tools**

- Open JPEG, PNG, WebP, AVIF, HEIC, SVG and other formats, whole folders and archives.
- Save as WebP, AVIF, JPEG or PNG and fit every file into a size limit.
- Crop, resize, round the corners, remove the background, draw and add text.

**Code tools**

| Group | Tools |
| --- | --- |
| Format | JSON, CSS, YAML ↔ JSON, SQL |
| Encode | Base64, URL, JWT, hash |
| Text | Regex, diff, case and slug |
| Web | SVG, favicon, color, timestamp |

## Install

You need [Node.js](https://nodejs.org) 22.12 or 24 and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/defosu-dev/ceratora.git
cd ceratora
pnpm install
```

## Usage

Start the development server and open <http://localhost:3000>:

```bash
pnpm dev
```

Offline mode works only in a production build:

```bash
pnpm build
pnpm start
```

## Configuration

Both variables are optional and are read during the build.

| Variable | Purpose | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Site address for search engines and social previews | The Vercel production address, or localhost elsewhere |
| `NEXT_PUBLIC_BG_MODEL_HOST` | Your own host for the background removal model | Hugging Face |

The background removal model (115 to 192 MB) is downloaded on first use and then kept in the browser.

## Project structure

```text
app/          Pages and interface
components/   Shared interface parts
lib/image/    Image processing
lib/code/     Code tools logic
lib/i18n/     Texts in three languages
public/       Static files and the service worker
tests/        Unit tests
```

## Maintainers

[@defosu-dev](https://github.com/defosu-dev)

## Credits

Built with [Next.js](https://nextjs.org) and [Tailwind CSS](https://tailwindcss.com). Image work relies on:

- [Transformers.js](https://github.com/huggingface/transformers.js) (Apache-2.0) and [BiRefNet](https://huggingface.co/onnx-community/BiRefNet_lite) (MIT) for background removal
- [jSquash](https://github.com/jamsinclair/jSquash) (Apache-2.0) for AVIF, WebP and PNG
- [libheif-js](https://github.com/catdad-experiments/libheif-js) (LGPL-3.0, unmodified) for HEIC

## Contributing

Ask questions and report bugs in [issues](https://github.com/defosu-dev/ceratora/issues). Pull requests are welcome. Run `pnpm test` and `pnpm lint` before you open one.

## License

UNLICENSED © [defosu-dev](https://github.com/defosu-dev). All rights reserved.
