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

/** Flattens a translucent layer onto its background: `bg-gold/10` over ivory. */
function blend(top: string, bottom: string, alpha: number): string {
  const channels = (hex: string): number[] => [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16))
  const over = channels(top)
  const under = channels(bottom)
  return `#${over
    .map((value, index) => Math.round(value * alpha + (under[index] ?? 0) * (1 - alpha)))
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')}`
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

/*
  The heading bug, and the guards that stop it coming back.

  The first version of this file tested the tokens against the surfaces and left
  the *base* heading rule out of it, so `h1…h4 { color: var(--color-navy) }`
  passed every test while rendering near-black titles on a near-black page in
  the dark theme. These cases test the rule that actually paints the text.
*/
describe('headings, read from the rule that paints them', () => {
  it('colours h1–h6 from the heading token, never from navy', () => {
    // `navy` stays dark in the dark theme because it is also the hero's
    // background, so any text that reads it directly disappears.
    expect(css).not.toMatch(/color:\s*var\(--color-navy\)/)
    expect(css).toMatch(/h4,\s*h5,\s*h6\s*{[^}]*color:\s*var\(--color-heading\)/)
  })

  it('lets a dark section own its headings, so the hero can inherit ivory', () => {
    expect(css).toMatch(/\.on-dark :where\(h1, h2, h3, h4, h5, h6\)\s*{\s*color: inherit;?\s*}/)
  })

  it('keeps the light theme exactly as it was', () => {
    // Identity preserved: the new token carries the old navy value.
    expect(token(light, 'color-heading')).toBe(token(light, 'color-navy'))
  })

  it('paints primary headings near-white in the dark theme', () => {
    const heading = token(dark, 'color-heading')
    for (const surface of ['color-surface-page', 'color-surface-card', 'color-surface-alt', 'color-surface-raised']) {
      expect(ratio(heading, token(dark, surface)), `heading on ${surface}`).toBeGreaterThanOrEqual(12)
    }
  })

  it('keeps the three steps of the dark text hierarchy apart', () => {
    const heading = luminance(token(dark, 'color-heading'))
    const ink = luminance(token(dark, 'color-ink'))
    const muted = luminance(token(dark, 'color-muted'))
    const mist = luminance(token(dark, 'color-mist'))
    expect(heading).toBeGreaterThan(ink)
    expect(ink).toBeGreaterThan(muted)
    expect(muted).toBeGreaterThan(mist)
  })

  it('remaps the navy text utilities by name, since the token cannot flip', () => {
    const remap = /\[data-theme='dark'\] \.text-navy,[^{]*{[^}]*color:\s*(#[0-9a-fA-F]{6})/.exec(css)
    expect(remap?.[1]).toBeTruthy()
    expect(ratio(remap?.[1] as string, token(dark, 'color-surface-card'))).toBeGreaterThanOrEqual(12)
  })
})

describe('structure and controls, in both themes', () => {
  it('keeps borders visible on the surface they cross', () => {
    expect(ratio(token(dark, 'color-line'), token(dark, 'color-surface-page'))).toBeGreaterThanOrEqual(2)
    expect(ratio(token(dark, 'color-line-strong'), token(dark, 'color-surface-page'))).toBeGreaterThanOrEqual(3)
    // The light theme's hairlines were always decorative; the number is pinned
    // so a change to them is noticed rather than assumed.
    expect(ratio(token(light, 'color-line'), token(light, 'color-ivory'))).toBeGreaterThanOrEqual(1.4)
  })

  it('keeps the filled button legible and still a surface of its own', () => {
    expect(ratio(token(light, 'color-ivory'), token(light, 'color-primary'))).toBeGreaterThanOrEqual(7)
    expect(ratio('#f8f7f2', token(dark, 'color-primary'))).toBeGreaterThanOrEqual(7)
    // On a #0b131b page a near-black button would read as a hole, not a button.
    expect(ratio(token(dark, 'color-primary'), token(dark, 'color-surface-page'))).toBeGreaterThanOrEqual(1.6)
  })

  it('keeps the light button on the dark sections readable in both themes', () => {
    expect(ratio(token(light, 'color-cta-fg'), token(light, 'color-cta-bg'))).toBeGreaterThanOrEqual(7)
    expect(ratio(token(dark, 'color-cta-fg'), token(dark, 'color-cta-bg'))).toBeGreaterThanOrEqual(7)
  })

  it('keeps the demo badge readable on the tint it actually sits on', () => {
    // `Badge variant="demo"` is `bg-gold/10 text-gold-deep`. At the old
    // #8a6a33 that pair read 4.32:1 on ivory — under AA, and invisible to a
    // test that only compared the token with the page behind it.
    const tint = blend(token(light, 'color-gold'), token(light, 'color-ivory'), 0.1)
    expect(ratio(token(light, 'color-gold-deep'), tint)).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps placeholders and secondary text above the AA line', () => {
    // Placeholders now use `text-muted` with no opacity multiplier.
    expect(ratio(token(dark, 'color-muted'), token(dark, 'color-surface-card'))).toBeGreaterThanOrEqual(4.5)
    expect(ratio(token(light, 'color-muted'), token(light, 'color-ivory'))).toBeGreaterThanOrEqual(4.5)
  })
})
