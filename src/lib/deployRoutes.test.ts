import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Vercel serves `dist/` as static files: a route only works on the deployed
 * origin if the build wrote an HTML file for it, or `vercel.json` rewrites it
 * to the app shell. The dev server, by contrast, answers every path with
 * `index.html` — so a missing rewrite is invisible locally and 404s in
 * production. That is exactly how `/register-institute` shipped broken, hence
 * these tests.
 */

const ROOT = process.cwd()

function read(relativePath: string): string {
  return readFileSync(path.join(ROOT, relativePath), 'utf8')
}

type Rewrite = { source: string; destination: string }

function rewrites(): Rewrite[] {
  const config = JSON.parse(read('vercel.json')) as { rewrites?: Rewrite[] }
  return config.rewrites ?? []
}

/** Must mirror `PUBLIC_ROUTES` in `src/prerender/entry.tsx`. */
const PRERENDERED = ['/', '/schools', '/schools/:slug', '/quiz', '/compare', '/about']

/** Every `<Route path="…">` the app declares, plus the index route. */
function appRoutes(): string[] {
  const source = read('src/App.tsx')
  const declared = [...source.matchAll(/<Route\s+path="([^"]+)"/g)].map((match) => match[1]!)
  // Declared paths are relative; compare them as absolute URLs.
  return ['/', ...declared.map((route) => (route.startsWith('/') ? route : `/${route}`))]
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Vercel sources use `(.*)` for a capture group; everything else is literal. */
function matchesSource(source: string, urlPath: string): boolean {
  const parts = source.split('(.*)')
  if (parts.length === 1) return source === urlPath
  return new RegExp(`^${parts.map(escapeRegExp).join('.*')}$`).test(urlPath)
}

/** A concrete URL for a route pattern: `/schools/:slug` → `/schools/sample`. */
function sampleUrl(routePath: string): string {
  return routePath.replace(/:[^/]+/g, 'sample')
}

describe('deployed origin can serve every route', () => {
  const routes = appRoutes()
  const rules = rewrites()
  const routable = routes.filter((route) => route !== '*' && route !== '/*')

  it('declares the routes this test knows about', () => {
    expect(routes).toContain('/register-institute')
    expect(routes).toContain('/app/admin/institutes')
    expect(routes).toContain('/enquiry/:schoolSlug')
  })

  it.each(routable)('%s is prerendered or rewritten to the app shell', (route) => {
    if (PRERENDERED.includes(route)) return
    const url = sampleUrl(route)
    const served = rules.some((rule) => matchesSource(rule.source, url))
    expect(served, `${url} has no file and no rewrite in vercel.json`).toBe(true)
  })

  it('rewrites the institute registration page', () => {
    // Regression: shipped as a 404 because the page is not prerendered.
    expect(rules.map((rule) => rule.source)).toContain('/register-institute')
  })

  it('points every rewrite at an HTML file the build writes', () => {
    for (const rule of rules) {
      expect(rule.destination, rule.source).toMatch(/\.html$/)
      expect(rule.destination.startsWith('/'), rule.source).toBe(true)
    }
    const shell = rules[0]?.destination ?? ''
    if (existsSync(path.join(ROOT, 'dist'))) {
      expect(existsSync(path.join(ROOT, 'dist', shell.slice(1))), `${shell} missing from dist`).toBe(
        true,
      )
    }
  })

  it('never lets a rewrite shadow a prerendered page', () => {
    for (const rule of rules) {
      for (const route of PRERENDERED) {
        expect(
          matchesSource(rule.source, sampleUrl(route)),
          `${rule.source} would shadow prerendered ${route}`,
        ).toBe(false)
      }
    }
  })

  it('keeps the prerender list in sync with src/prerender/entry.tsx', () => {
    const entry = read('src/prerender/entry.tsx')
    for (const route of PRERENDERED) {
      if (route === '/' || route.includes(':')) continue
      expect(entry, `${route} is no longer prerendered`).toContain(`'${route}'`)
    }
    expect(entry).toContain('/schools/${school.slug}')
  })
})
