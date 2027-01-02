import { expect, test } from '@playwright/test'

/**
 * Text contrast, in a real browser, in both themes, at both widths.
 *
 * The unit file (`src/lib/themeContrast.test.ts`) checks the tokens; this checks
 * what a reader actually gets. It walks every text-bearing element on a page,
 * works out the colour it is painted and the composite background behind it,
 * and fails if the pair is below WCAG AA for its size.
 *
 * It exists because the token tests passed while every heading on the site was
 * navy-on-navy: the bug lived in a base rule, not in a token, so only a
 * browser could see it.
 */

const THEME_KEY = 'boardingedu-theme:v1'

const ROUTES = [
  { path: '', name: 'home' },
  { path: 'schools', name: 'schools' },
  { path: 'schools/kaveri-valley-international-school', name: 'school profile' },
  { path: 'about', name: 'about' },
  // The matching page with answers on it: the chips, the band legend and the
  // cards are surfaces that only exist after a choice is made.
  { path: 'quiz?class=7&boarding=full&priorities=scholarships', name: 'matching page' },
  { path: 'register-institute', name: 'institute registration' },
] as const

const WIDTHS = [
  { width: 390, height: 844, name: 'phone' },
  { width: 1280, height: 900, name: 'desktop' },
] as const

type Violation = {
  element: string
  text: string
  color: string
  background: string
  ratio: number
  required: number
}

async function audit(page: import('@playwright/test').Page): Promise<Violation[]> {
  return page.evaluate(() => {
    // Any CSS colour syntax (rgb, oklab, color-mix output) resolves to sRGB
    // through a canvas, which is the only reliable way to read them back.
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })

    type Rgba = { r: number; g: number; b: number; a: number }

    const resolve = (value: string): Rgba => {
      if (!context) return { r: 0, g: 0, b: 0, a: 1 }
      context.clearRect(0, 0, 1, 1)
      context.fillStyle = '#010203'
      context.fillStyle = value
      context.fillRect(0, 0, 1, 1)
      const pixel = context.getImageData(0, 0, 1, 1).data
      return { r: pixel[0] ?? 0, g: pixel[1] ?? 0, b: pixel[2] ?? 0, a: (pixel[3] ?? 255) / 255 }
    }

    const over = (top: Rgba, bottom: Rgba): Rgba => ({
      r: top.r * top.a + bottom.r * (1 - top.a),
      g: top.g * top.a + bottom.g * (1 - top.a),
      b: top.b * top.a + bottom.b * (1 - top.a),
      a: 1,
    })

    const channel = (value: number): number => {
      const srgb = value / 255
      return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
    }

    const luminance = (color: Rgba): number =>
      0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b)

    const contrast = (a: Rgba, b: Rgba): number => {
      const first = luminance(a)
      const second = luminance(b)
      const [lightest, darkest] = first > second ? [first, second] : [second, first]
      return (lightest + 0.05) / (darkest + 0.05)
    }

    const hex = (color: Rgba): string =>
      `#${[color.r, color.g, color.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

    const pageBackground = (): Rgba => {
      const body = resolve(getComputedStyle(document.body).backgroundColor)
      return body.a >= 0.999 ? body : over(body, { r: 255, g: 255, b: 255, a: 1 })
    }

    const backgroundBehind = (element: Element): Rgba | null => {
      const layers: Rgba[] = []
      let node: Element | null = element
      while (node) {
        const style = getComputedStyle(node)
        // Text over a photograph or a gradient cannot be judged from the
        // computed colour alone; those are covered by reading, not by this test.
        if (style.backgroundImage !== 'none') return null
        const layer = resolve(style.backgroundColor)
        if (layer.a > 0) {
          layers.push(layer)
          if (layer.a >= 0.999) break
        }
        node = node.parentElement
      }
      let base = pageBackground()
      for (let index = layers.length - 1; index >= 0; index -= 1) {
        const layer = layers[index]
        if (layer) base = over(layer, base)
      }
      return base
    }

    const selector = [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'p', 'li', 'dt', 'dd', 'label', 'blockquote', 'figcaption', 'caption',
      'a', 'button', 'summary', 'th', 'td', 'span',
    ].join(',')

    const overMedia = (element: Element): boolean => {
      const rect = element.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) return false
      if (rect.bottom < 0 || rect.top > window.innerHeight) return false
      const stack = document.elementsFromPoint(
        rect.left + rect.width / 2,
        Math.min(Math.max(rect.top + rect.height / 2, 1), window.innerHeight - 1),
      )
      for (const node of stack) {
        if (node === element || element.contains(node) || node.contains(element)) continue
        const tag = node.tagName.toLowerCase()
        if (tag === 'img' || tag === 'svg' || tag === 'canvas' || tag === 'video') return true
        if (getComputedStyle(node).backgroundImage !== 'none') return true
      }
      return false
    }

    const found: Violation[] = []

    for (const element of Array.from(document.querySelectorAll(selector))) {
      if (element.closest('[aria-hidden="true"]')) continue
      if ((element as HTMLElement).matches(':disabled, [aria-disabled="true"]')) continue
      if (element.getClientRects().length === 0) continue

      // Only elements that paint their own words.
      const ownText = Array.from(element.childNodes)
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent ?? '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (!ownText) continue

      const style = getComputedStyle(element)
      if (Number(style.opacity) < 0.9) continue
      if (style.visibility === 'hidden') continue
      if (style.textShadow !== 'none' && style.color === 'rgba(0, 0, 0, 0)') continue

      const background = backgroundBehind(element)
      if (!background) continue
      // A caption sitting on a photograph cannot be judged from the computed
      // colour of its ancestors; ask the browser what is actually behind the
      // words at that point on the screen.
      if (overMedia(element)) continue

      const foreground = resolve(style.color)
      // `text-transparent` is used for icon glyphs whose words live in a
      // visually-hidden sibling; there is nothing painted to measure.
      if (foreground.a < 0.1) continue
      const painted = over(foreground, background)

      const fontSize = Number.parseFloat(style.fontSize)
      const weight = Number.parseInt(style.fontWeight, 10) || 400
      const isLarge = fontSize >= 24 || (fontSize >= 18.66 && weight >= 700)
      const required = isLarge ? 3 : 4.5

      const ratio = contrast(painted, background)
      if (ratio + 0.01 < required) {
        found.push({
          element: `${element.tagName.toLowerCase()}${element.className ? `.${String(element.className).trim().split(/\s+/).join('.')}` : ''}`,
          text: ownText.slice(0, 60),
          color: hex(foreground),
          background: hex(background),
          ratio: Math.round(ratio * 100) / 100,
          required,
        })
      }
    }

    return found
  })
}

async function settle(page: import('@playwright/test').Page) {
  // Walk the page so any scroll-triggered reveal has run, then come back up.
  await page.evaluate(async () => {
    const step = Math.round(window.innerHeight * 0.8)
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y)
      await new Promise((resolve) => setTimeout(resolve, 40))
    }
    window.scrollTo(0, 0)
    await new Promise((resolve) => setTimeout(resolve, 80))
  })
}

for (const theme of ['light', 'dark'] as const) {
  for (const width of WIDTHS) {
    test(`every visible word is readable in ${theme}, ${width.name}`, async ({ page }) => {
      // Theme contrast is not a motion feature, and the once-per-session opening
      // panel would paint over the page mid-animation.
      test.skip(test.info().project.name === 'motion-on', 'theme contrast does not depend on motion')
      test.setTimeout(120_000)
      await page.setViewportSize({ width: width.width, height: width.height })
      await page.addInitScript(
        (payload: [string, string]) => window.localStorage.setItem(payload[0], payload[1]),
        [THEME_KEY, theme] as [string, string],
      )

      const failures: string[] = []

      for (const route of ROUTES) {
        await page.goto(route.path)
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
        await expect(page.locator('h1').first()).toBeVisible()
        await settle(page)

        const violations = await audit(page)
        for (const violation of violations.slice(0, 8)) {
          failures.push(
            `${route.name} (${width.name}/${theme}): "${violation.text}" is ${violation.color} on ` +
              `${violation.background} — ${violation.ratio}:1, needs ${violation.required}:1 [${violation.element}]`,
          )
        }
      }

      expect(failures, failures.join('\n')).toEqual([])
    })
  }
}
