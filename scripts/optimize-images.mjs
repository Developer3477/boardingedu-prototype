/**
 * Turns the source photographs into the two sizes the interface actually uses.
 *
 * The source files are ~1900px wide and ~600KB each, which is a laptop-sized
 * luxury and a phone-sized insult. The card wants 640px, the profile header
 * wants 1200px; anything larger is bytes nobody sees.
 *
 * Run with: node scripts/optimize-images.mjs <source-dir>
 * Sources are expected in `assets/source-images/` and are NOT committed — the
 * generated WebP files in `public/images/` are what ship.
 */
import { mkdir, readdir, stat } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const sourceDir = process.argv[2] ?? 'assets/source-images'
const outDir = 'public/images/schools'

const SIZES = [
  { suffix: '-640', width: 640 },
  { suffix: '-1200', width: 1200 },
]

const files = (await readdir(sourceDir)).filter((name) => /\.(jpe?g|png)$/i.test(name))
if (files.length === 0) {
  console.error(`No images found in ${sourceDir}`)
  process.exit(1)
}

await mkdir(outDir, { recursive: true })

let total = 0
for (const file of files) {
  const base = path.parse(file).name
  for (const size of SIZES) {
    const out = path.join(outDir, `${base}${size.suffix}.webp`)
    await sharp(path.join(sourceDir, file))
      .resize({ width: size.width, withoutEnlargement: true })
      .webp({ quality: 74, effort: 6 })
      .toFile(out)
    const bytes = (await stat(out)).size
    total += bytes
    console.log(`${out.padEnd(56)} ${(bytes / 1024).toFixed(0)}KB`)
  }
}

console.log(`\n${files.length} images, ${SIZES.length} sizes each, ${(total / 1024 / 1024).toFixed(2)}MB total`)
