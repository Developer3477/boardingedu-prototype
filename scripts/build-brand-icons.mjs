/**
 * Builds the favicon and app icons from one source of truth.
 *
 * The mark has two locked variants, because they solve different problems:
 *
 *   `small`  — a solid disc with a thick open book. Hairlines disappear at
 *              16px, so this variant uses mass instead of strokes. Used for
 *              every icon at 48px and under, and for app icons.
 *   `large`  — the ring with the book inside, for anywhere the mark is drawn
 *              at 32px or more on a light background. Rendered by the React
 *              component in `src/components/brand/BrandMark.tsx`, not here.
 *
 * Run with `npm run build:brand`. Regenerates:
 *   public/favicon.svg
 *   public/brand/icon-16.png, -32.png, -48.png, -128.png, -512.png
 *   public/apple-touch-icon.png (180x180)
 */
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const require = createRequire(import.meta.url)
const sharp = require('sharp')

const ROOT = new URL('..', import.meta.url).pathname
const PUBLIC = join(ROOT, 'public')

const NAVY = '#12263F'
const IVORY = '#FBF8F1'

/**
 * Two page geometries, both measured rather than chosen by eye. The 16px icon
 * was tested by rasterising both at true size and viewing the pixels: the
 * `large` pages lose their valley and read as two grey blobs, while the `tiny`
 * pages keep an unmistakable notch. So 16–48px use `tiny`, 128px and up use
 * `large`.
 */
const PAGES_LARGE = `
  <path d="M3.4 8.1C6.6 7.9 9.9 9.2 11.1 11.3v5.9c-1.6-1.5-4.9-2.4-7.7-1.8z" fill="${IVORY}"/>
  <path d="M20.6 8.1C17.4 7.9 14.1 9.2 12.9 11.3v5.9c1.6-1.5 4.9-2.4 7.7-1.8z" fill="${IVORY}"/>`

const PAGES_TINY = `
  <path d="M2.6 7.5C6 7.3 9.6 8.6 11 11v6.5c-1.5-1.6-5-2.6-8.4-1.9z" fill="${IVORY}"/>
  <path d="M21.4 7.5C18 7.3 14.4 8.6 13 11v6.5c1.5-1.6 5-2.6 8.4-1.9z" fill="${IVORY}"/>`

/** The favicon mark: a solid disc, because a ring at 16px turns into mush. */
const SMALL_MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="11" fill="${NAVY}"/>
  ${PAGES_TINY}
</svg>`

/** Same mark on an opaque rounded tile, for raster app icons. */
const tile = (pages) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <rect width="24" height="24" rx="5" fill="${NAVY}"/>
  ${pages}
</svg>`

/** Smallest size that can carry the finer page geometry. */
const LARGE_PAGES_FROM = 128

const SIZES = [16, 32, 48, 128, 512]

await mkdir(join(PUBLIC, 'brand'), { recursive: true })
await writeFile(join(PUBLIC, 'favicon.svg'), SMALL_MARK.replace('<svg ', '<svg role="img" aria-label="Global Boardings" '))

for (const size of SIZES) {
  const source = tile(size >= LARGE_PAGES_FROM ? PAGES_LARGE : PAGES_TINY)
  await sharp(Buffer.from(source), { density: 640 })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(join(PUBLIC, 'brand', `icon-${size}.png`))
}

await sharp(Buffer.from(tile(PAGES_LARGE)), { density: 640 })
  .resize(180, 180)
  .flatten({ background: NAVY })
  .png({ compressionLevel: 9 })
  .toFile(join(PUBLIC, 'apple-touch-icon.png'))

console.log(`brand icons written: favicon.svg, ${SIZES.map((s) => `${s}px`).join(', ')}, apple-touch 180px`)

/**
 * The share card. Deliberately type-free: the sandbox has no Manrope binary to
 * rasterise, and a share card set in the wrong typeface is worse branding than
 * no type at all. Mark, gold rule, navy field.
 */
const OG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${NAVY}"/>
  <g transform="translate(600 258) scale(9.6) translate(-12 -12)">
    <circle cx="12" cy="12" r="9.4" stroke="${IVORY}" stroke-width="1.6" fill="none"/>
    <path d="M6.4 9.6c2.3-.3 4.4.7 5.2 2.3v5.4c-1.3-1.2-3.5-1.9-5.7-1.5z" fill="${IVORY}"/>
    <path d="M17.6 9.6c-2.3-.3-4.4.7-5.2 2.3v5.4c1.3-1.2 3.5-1.9 5.7-1.5z" fill="${IVORY}"/>
  </g>
  <rect x="480" y="405" width="240" height="2" fill="#C49B58"/>
</svg>`

await sharp(Buffer.from(OG)).png({ compressionLevel: 9 }).toFile(join(PUBLIC, 'brand', 'og.png'))
console.log('share card written: public/brand/og.png (1200x630)')
