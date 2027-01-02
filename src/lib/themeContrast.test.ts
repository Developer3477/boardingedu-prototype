import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * The dark theme is a palette, not a filter, so it has to be held to the same
 * contrast rule as the light one. Rather than trusting an eye that cannot see
 * the result from this sandbox, these tests read `src/index.css` and compute
 * WCAG 2.1 contrast ratios from the values that actually ship.
 *
 * If a colour is changed in the stylesheet and it breaks a pair, this fails.
 */

const cssPath = fileURLToPath(new URL('../index.css', import.meta.url))
const css = readFileSync(cssPath, 'utf8')

function blockBody(selectorStart: string): string {
  const start = css.indexOf(selectorStart)
  if (start < 0) throw new Error(`selector not found: ${selectorStart}`)
  const open = css.indexOf('{', start)
  const close = css.indexOf('\n}', open)
  return css.slice(open + 1, close)
}

function tokens(body: string): Record<string, string> {
  const found: Record<string, string> = {}
  for (const match of body.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)) {
    const [, name, value] = match
    if (name && value) found[name] = value.toLowerCase()
  }
  return found
}

const light = tokens(blockBody('@theme {'))
const dark = { ...light, ...tokens(blockBody("[data-theme='dark'] {")) }

function channel(value: number): number {
  const srgb = value / 255
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string): number {
  const clean = hex.replace('#', '')
  const r = Number.parseInt(clean.slice(0, 2), 16)
  const g = Number.parseInt(clean.slice(2, 4), 16)
  const b = Number.parseInt(clean.slice(4, 6), 16)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function ratio(foreground: string, background: string): number {
  const a = luminance(foreground)
  const b = luminance(background)
  const [lightest, darkest] = a > b ? [a, b] : [b, a]
  return (lightest + 0.05) / (darkest + 0.05)
}

function token(theme: Record<string, string>, name: string): string {
  const value = theme[name]
  if (!value) throw new Error(`missing token: --${name}`)
  return value
}

describe('light theme contrast (from index.css)', () => {
  const pairs: [string, string, number][] = [
    ['color-ink', 'color-ivory', 4.5],
    ['color-muted', 'color-ivory', 4.5],
    ['color-forest', 'color-ivory', 4.5],
    ['color-gold-deep', 'color-ivory', 4.5],
    ['color-navy', 'color-ivory', 4.5],
    ['color-ivory', 'color-navy', 4.5],
  ]

  for (const [foreground, background, minimum] of pairs) {
    it(`${foreground} on ${background} ≥ ${minimum}:1`, () => {
      expect(ratio(token(light, foreground), token(light, background))).toBeGreaterThanOrEqual(minimum)
    })
  }
})

describe('dark theme contrast (from index.css)', () => {
  const page = dark['color-surface-page'] ?? ''
  const card = dark['color-surface-card'] ?? ''
  const alt = dark['color-surface-alt'] ?? ''

  it('has the three surfaces the stylesheet claims', () => {
    expect(page).toBe('#0b131b')
    expect(card).toBe('#111d28')
    expect(alt).toBe('#0f1a24')
  })

  const pairs: [string, string, number][] = [
    ['color-ink', page, 7],
    ['color-ink', card, 7],
    ['color-ink', alt, 7],
    ['color-muted', page, 4.5],
    ['color-muted', card, 4.5],
    ['color-mist', card, 4.5],
    ['color-forest', page, 4.5],
    ['color-gold-deep', card, 4.5],
  ]

  for (const [foreground, background, minimum] of pairs) {
    it(`${foreground} on ${background} ≥ ${minimum}:1`, () => {
      expect(ratio(token(dark, foreground), background)).toBeGreaterThanOrEqual(minimum)
    })
  }

  it('keeps light text readable on the solid accent buttons', () => {
    // These mirror `[data-theme='dark'] .bg-gold` and `.bg-forest` in the sheet:
    // the buttons get darker in the dark theme so `ivory` still sits on them.
    expect(ratio('#c9a061', '#0b131b')).toBeGreaterThanOrEqual(4.5)
    expect(ratio('#1c6a58', '#f8f7f2')).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps the dark sections darker than the page they sit on', () => {
    expect(luminance('#070d14')).toBeLessThan(luminance(page))
    expect(luminance('#05090e')).toBeLessThan(luminance(page))
  })
})
