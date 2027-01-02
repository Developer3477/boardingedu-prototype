// Runs after the client build and the prerenderer (npm's postbuild hook) and
// does one thing: when the build is the GitHub Pages **mirror**, mark every HTML
// file `noindex` so the two hosts never compete for the same pages. Vercel is the
// canonical site; Pages stays live as a working backup.
//
//   VITE_NOINDEX=1 npm run build   -> every dist/**/*.html gets a robots noindex
//   npm run build                  -> untouched (the Vercel build)
//
// Idempotent: running it twice cannot add the tag twice.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(root, 'dist')

if (process.env.VITE_NOINDEX !== '1') {
  process.exit(0)
}

if (!existsSync(distDir)) {
  console.error('postbuild-mirror: dist/ is missing — did the build run?')
  process.exit(1)
}

/** Every .html file under dist/, including the prerendered route files and 404.html. */
function htmlFiles(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) return htmlFiles(full)
    return full.endsWith('.html') ? [full] : []
  })
}

const marker = 'name="robots" content="noindex"'
const files = htmlFiles(distDir)
let touched = 0

for (const file of files) {
  const html = readFileSync(file, 'utf8')
  if (html.includes(marker)) continue

  // Pages that already carry a robots tag (private routes) keep their own.
  if (!html.includes('</head>')) {
    console.error(`postbuild-mirror: no </head> in ${path.relative(root, file)}`)
    process.exit(1)
  }

  writeFileSync(
    file,
    html.replace(
      '</head>',
      `  <meta ${marker}>\n  <!-- Mirror of the canonical Vercel deployment. Kept out of search results on purpose. -->\n</head>`,
    ),
  )
  touched += 1
}

console.log(`postbuild-mirror: noindex on ${touched} of ${files.length} HTML files`)
