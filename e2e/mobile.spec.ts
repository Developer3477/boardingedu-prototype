import { expect, test, type Page } from '@playwright/test'

/**
 * The mobile audit, as assertions rather than opinions.
 *
 * I cannot look at a 320px screen in this environment — there is no browser in
 * the sandbox — so every claim in the mobile report is either measured here, in
 * CI, or absent. The spec drives the sizes from the brief, and drives them
 * through the *expensive* states (three schools in the comparison table, the
 * filter drawer open, the menu open), because the pages that passed before did
 * so while empty.
 */

const VIEWPORTS = [
  { name: '320x568', width: 320, height: 568 },
  { name: '360x800', width: 360, height: 800 },
  { name: '375x812', width: 375, height: 812 },
  { name: '390x844', width: 390, height: 844 },
  { name: '393x873', width: 393, height: 873 },
  { name: '414x896', width: 414, height: 896 },
  { name: '430x932', width: 430, height: 932 },
  { name: '768x1024', width: 768, height: 1024 },
]

/** The opening panel is once per session; skip it so these are page tests. */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('boardingedu-one:opening-shown:v1', '1')
  })
})

async function firstSlugs(page: Page, count: number): Promise<string[]> {
  await page.goto('schools')
  await page.locator('a[href*="/schools/"]').first().waitFor()
  const slugs = await page.locator('a[href*="/schools/"]').evaluateAll((links) =>
    links
      .map((link) => (link as HTMLAnchorElement).pathname.split('/').filter(Boolean).pop() ?? '')
      .filter((slug) => slug !== '' && slug !== 'schools'),
  )
  return [...new Set(slugs)].slice(0, count)
}

async function overflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
}

test('no page scrolls sideways at any of the eight target sizes', async ({ page }) => {
  // Three schools is the widest the comparison table ever gets.
  const three = await firstSlugs(page, 3)
  expect(three.length).toBe(3)

  const paths = [
    '',
    'schools',
    `compare?schools=${encodeURIComponent(three.join(','))}`,
    `schools/${three[0]}`,
    'quiz',
    'about',
  ]

  for (const viewport of VIEWPORTS) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    for (const path of paths) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await overflow(page), `/${path} overflows at ${viewport.name}`).toBeLessThanOrEqual(1)
    }
  }
})

test('the comparison table fits three schools at the narrowest width', async ({ page }) => {
  const three = await firstSlugs(page, 3)
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto(`compare?schools=${encodeURIComponent(three.join(','))}`)

  // Every school column has to be on screen at once, which is what the fixed
  // 76px attribute column and `table-fixed` are for. A sideways scroll here
  // would mean the table silently became a spreadsheet.
  const table = page.locator('table')
  const box = (await table.boundingBox()) ?? { x: 0, width: 0 }
  expect(box.width).toBeLessThanOrEqual(320)
  const count = await page.locator('thead th').count()
  expect(count).toBeGreaterThanOrEqual(4)
})

test('the mobile menu opens, closes, locks the page and returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('')

  const trigger = page.getByRole('button', { name: /open menu/i })
  await expect(trigger).toBeVisible()
  await trigger.click()

  const nav = page.getByRole('navigation', { name: 'Main' }).last()
  await expect(nav).toBeVisible()

  // Opening the menu must not leave the page scrolling behind it.
  const overflowHidden = await page.evaluate(
    () => getComputedStyle(document.body).overflow !== 'visible',
  )
  expect(overflowHidden, 'body scroll is not locked while the menu is open').toBe(true)

  // Navigation from the menu works and the menu gets out of the way.
  await nav.getByRole('link', { name: /find schools/i }).click()
  await expect(page).toHaveURL(/schools/)
  await expect(page.getByRole('button', { name: /open menu/i })).toBeVisible()
})

test('the filter drawer opens on a phone and applies a filter', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('schools')

  // Below lg the filters are a dialog, not a sidebar.
  const filterButton = page.getByRole('button', { name: /filters/i })
  await expect(filterButton).toBeVisible()
  await filterButton.click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const box = (await dialog.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 }
  expect(box.width).toBeLessThanOrEqual(390)
  expect(box.height).toBeLessThanOrEqual(844)

  // Filters apply live while the drawer is open, and the drawer's own button
  // carries the count — that is the confirmation, not a closed dialog.
  await dialog.getByRole('checkbox').first().click()
  await expect(page).toHaveURL(/gender=|board=|boarding=/)

  const apply = dialog.getByRole('button', { name: /show \d+ schools?/i })
  await expect(apply).toBeVisible()
  await apply.click()
  await expect(dialog).toBeHidden()

  // The heading is only reachable again once the modal stops hiding the page.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByTestId('result-count')).toBeVisible()
})

test('every control a thumb has to hit is at least 24px, at 390px wide', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })

  for (const path of ['', 'schools', 'quiz', 'compare']) {
    await page.goto(path)

    const small = await page.evaluate(() => {
      const MIN = 24
      const findings: { what: string; w: number; h: number }[] = []
      const controls = document.querySelectorAll<HTMLElement>(
        'button, [role="button"], select, input:not([type="hidden"]), [role="checkbox"], [role="radio"]',
      )

      for (const element of controls) {
        const rect = element.getBoundingClientRect()
        if (rect.width === 0 || rect.height === 0) continue
        const style = getComputedStyle(element)
        if (style.visibility === 'hidden' || style.display === 'none') continue

        // The tap target of a checkbox is its label, not the 18px box inside it:
        // WCAG 2.5.8 measures what a pointer can activate.
        let width = rect.width
        let height = rect.height
        const isToggle = element.matches('[role="checkbox"], [role="radio"], input[type="checkbox"], input[type="radio"]')
        if (isToggle) {
          const id = element.id
          const label =
            element.closest('label') ??
            (id ? document.querySelector<HTMLElement>(`label[for="${id}"]`)?.closest('label') : null) ??
            element.parentElement
          const labelRect = label?.getBoundingClientRect()
          if (labelRect) {
            width = Math.max(width, labelRect.width)
            height = Math.max(height, labelRect.height)
          }
        }

        if (width < MIN || height < MIN) {
          findings.push({
            what: `${element.tagName.toLowerCase()}:${(element.textContent ?? element.getAttribute('aria-label') ?? '').trim().slice(0, 40)}`,
            w: Math.round(width),
            h: Math.round(height),
          })
        }
      }
      return findings
    })

    expect(small, `under-24px controls on /${path}`).toEqual([])
  }
})

test('reduced motion stops the loop and still leaves the content in place', async ({ page }) => {
  // This project runs with `reducedMotion: 'reduce'`, which is the visitor's
  // own setting — the harder of the two off switches to honour, because it can
  // not be caught at build time.
  await page.setViewportSize({ width: 390, height: 844 })

  for (const path of ['', 'schools', 'quiz', 'compare']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.waitForTimeout(400)

    const report = await page.evaluate(() => {
      const looping = document
        .getAnimations()
        .filter((animation) => {
          const timing = animation.effect?.getTiming()
          return timing?.iterations === Infinity || (timing?.iterations ?? 1) > 1
        })
        .map((animation) => (animation as CSSAnimation).animationName ?? 'unnamed')

      // A faint decorative overlay is fine; a headline stuck part-way through a
      // fade is not. These are the elements a visitor actually reads. A disabled
      // control is dimmed on purpose, so it is not mid-fade and is skipped.
      const faint = [...document.querySelectorAll<HTMLElement>('h1, h2, main a[href], main button')]
        .filter((element) => {
          const rect = element.getBoundingClientRect()
          if (rect.width === 0 || rect.height === 0) return false
          if (element.matches(':disabled, [aria-disabled="true"]')) return false
          if (element.closest('[aria-hidden="true"]')) return false
          return Number.parseFloat(getComputedStyle(element).opacity) < 0.99
        })
        .map((element) => `${element.tagName.toLowerCase()} ${(element.textContent ?? '').trim().slice(0, 30)}`)

      return { looping, faint }
    })

    expect(report.looping, `looping animation on /${path}`).toEqual([])
    expect(report.faint, `half-faded content on /${path}`).toEqual([])
  }
})

test('reduced motion keeps the 3D layer off the wire entirely', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })

  // Only the library itself counts: the dev server also serves this repo's own
  // `WebGLAmbient.tsx` module, which obviously has to be requested for the
  // component to render — and to render *nothing*.
  const threeRequests: string[] = []
  page.on('request', (request) => {
    const url = request.url()
    if (/\/node_modules\/.*three|three\.module/i.test(url)) threeRequests.push(url)
  })

  await page.goto('')
  await page.evaluate(() => window.scrollTo(0, 1200))
  await page.waitForTimeout(600)

  // three.js is a separate ~170 KB gzip chunk. With the visitor asking for less
  // motion it must not be fetched at all, not merely left invisible.
  expect(threeRequests).toEqual([])
  expect(await page.locator('canvas').count()).toBe(0)
})

test('the story says where you are while you scroll it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('')

  const marker = page.getByText(/^Step \d of 5$/)
  await expect(marker).toBeVisible()
  await expect(marker).toHaveText('Step 1 of 5')

  // Jump to the fourth step: the marker has to follow the thumb, not the top.
  await page.getByRole('heading', { name: /send one enquiry/i }).scrollIntoViewIfNeeded()
  await expect(marker).toHaveText(/Step [34] of 5/)
})
