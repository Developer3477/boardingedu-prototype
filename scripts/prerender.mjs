// Static prerendering for the public pages.
//
// Why: a single-page app ships one nearly empty HTML file, so every URL has the
// same <title> and no content until JavaScript runs. This script renders each
// public route with the real components (react-dom/server), writes the result
// into its own HTML file, and gives every page its own title, description and
// canonical URL.
//
// How it runs:
//   1. `vite build` writes dist/index.html plus the client bundle.
//   2. `vite build --ssr src/prerender/entry.tsx` writes a Node bundle of the
//      same components to dist-ssr/.
//   3. This script imports that bundle, renders each route, and writes
//      dist/<route>/index.html, dist/404.html (the SPA fallback GitHub Pages
//      needs), dist/sitemap.xml and dist/robots.txt.
//
// The page is not hydrated: main.tsx mounts with createRoot(), so the browser
// replaces the snapshot with the live app on first paint. The snapshot exists
// for crawlers and for the moment before the bundle arrives.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDir = path.join(root, 'dist')
const ssrDir = path.join(root, 'dist-ssr')
const templatePath = path.join(distDir, 'index.html')

if (!existsSync(templatePath)) {
  console.error('prerender: dist/index.html is missing — run the client build first.')
  process.exit(1)
}

const template = readFileSync(templatePath, 'utf8')

if (!template.includes('<!-- seo:start') || !template.includes('<!-- seo:end')) {
  console.error('prerender: index.html needs the <!-- seo:start --> / <!-- seo:end --> markers.')
  process.exit(1)
}

const entryPath = path.join(ssrDir, 'entry.js')
if (!existsSync(entryPath)) {
  console.error('prerender: dist-ssr/entry.js is missing — run the SSR build first.')
  process.exit(1)
}

const { renderRoute, PUBLIC_ROUTES } = await import(pathToFileURL(entryPath).href)

/** Public routes, in the order they are written to the sitemap. */
const routes = PUBLIC_ROUTES

function fileForRoute(route) {
  if (route === '/') return path.join(distDir, 'index.html')
  return path.join(distDir, route.replace(/^\//, ''), 'index.html')
}

function pageHtml(route) {
  const { html, head } = renderRoute(route)
  const withHead = template.replace(
    /<!-- seo:start[\s\S]*?<!-- seo:end -->/,
    `<!-- seo:start -->\n    ${head}\n    <!-- seo:end -->`,
  )
  return withHead.replace('<div id="root"></div>', `<div id="root">${html}</div>`)
}

let written = 0
for (const route of routes) {
  const file = fileForRoute(route)
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, pageHtml(route))
  written += 1
}

// Two more shells, both intentionally empty of content:
//
//   app.html   the shell Vercel rewrites /app/*, /signin and /enquiry/* to.
//              Keeping these out of index.html means an app route never flashes
//              the marketing page before the router takes over.
//   404.html   GitHub Pages serves this for any path with no file behind it, so
//              a deep link still boots the app instead of showing a bare GitHub
//              "not found" page. It is also correct for a genuinely missing URL.
function shellHtml(route) {
  const { head } = renderRoute(route)
  return template.replace(
    /<!-- seo:start[\s\S]*?<!-- seo:end -->/,
    `<!-- seo:start -->\n    ${head}\n    <!-- seo:end -->`,
  )
}

writeFileSync(path.join(distDir, 'app.html'), shellHtml('/app'))
writeFileSync(path.join(distDir, '404.html'), shellHtml('/this-page-does-not-exist'))

const origin = (process.env.VITE_SITE_ORIGIN?.trim() || 'https://boardingedu-prototype.vercel.app').replace(/\/+$/, '')
const base = (process.env.VITE_BASE_PATH?.trim() || '/boardingedu-prototype/').replace(/\/?$/, '/')

writeFileSync(
  path.join(distDir, 'sitemap.xml'),
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...routes.map(
      (route) =>
        `  <url><loc>${origin}${route === '/' ? '/' : route}</loc><changefreq>monthly</changefreq><priority>${
          route === '/' ? '1.0' : route.startsWith('/schools/') ? '0.6' : '0.8'
        }</priority></url>`,
    ),
    '</urlset>',
    '',
  ].join('\n'),
)

// robots.txt is only respected at a domain root. On GitHub Pages the site lives
// under /boardingedu-prototype/, where crawlers ignore it — see docs/deployment.
writeFileSync(
  path.join(distDir, 'robots.txt'),
  [
    'User-agent: *',
    'Allow: /',
    'Disallow: /app',
    'Disallow: /signin',
    'Disallow: /signup',
    'Disallow: /forgot-password',
    'Disallow: /reset-password',
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n'),
)

rmSync(ssrDir, { recursive: true, force: true })

console.log(
  `prerender: wrote ${written} pages + 404.html + sitemap.xml + robots.txt (base ${base})`,
)
