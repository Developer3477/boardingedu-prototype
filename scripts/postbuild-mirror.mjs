// Runs after `vite build` (npm's postbuild hook) and does one thing: when the
// build is the GitHub Pages **mirror**, mark it `noindex` so the two hosts never
// compete for the same pages. Vercel is the canonical site; Pages stays live as
// a working backup.
//
//   VITE_NOINDEX=1 npm run build   -> dist/index.html gets a robots noindex
//   npm run build                  -> untouched (the Vercel build)
//
// Idempotent: running it twice cannot add the tag twice.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const indexPath = path.join(root, 'dist/index.html')

if (process.env.VITE_NOINDEX !== '1') {
  process.exit(0)
}

if (!existsSync(indexPath)) {
  console.error('postbuild-mirror: dist/index.html is missing — did the build run?')
  process.exit(1)
}

const marker = 'name="robots" content="noindex"'
const html = readFileSync(indexPath, 'utf8')

if (html.includes(marker)) {
  console.log('postbuild-mirror: noindex already present')
  process.exit(0)
}

if (!html.includes('</head>')) {
  console.error('postbuild-mirror: no </head> in dist/index.html')
  process.exit(1)
}

writeFileSync(
  indexPath,
  html.replace(
    '</head>',
    `  <meta ${marker}>\n  <!-- Mirror of the canonical Vercel deployment. Kept out of search results on purpose. -->\n</head>`,
  ),
)
console.log('postbuild-mirror: added noindex for the Pages mirror')
