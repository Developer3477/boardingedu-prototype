import { expect, test } from '@playwright/test'

/**
 * The same journeys the smoke suite walks, but with motion switched on.
 *
 * This file runs only in the `motion-on` project (`reducedMotion: 'no-preference'`),
 * so the opening panel, page transitions, staggered reveals and FLIP moves are
 * all live. Every assertion is about what a user can *do*, never about whether
 * an animation looked right: the point is that animation never blocks an
 * interaction, never leaves content invisible, and never shifts the layout.
 */

test.describe('with motion enabled', () => {
  test('the opening panel can be dismissed and does not block the hero', async ({ page }) => {
    await page.goto('')

    const opening = page.getByTestId('opening-sequence')
    // Session-scoped: it either plays on this first load or has been dismissed.
    if (await opening.isVisible()) {
      await page.getByRole('button', { name: /skip/i }).click()
      await expect(opening).toBeHidden()
    }

    // Content behind it was rendered the whole time, so this is not a race.
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/boarding school/i)
    const search = page.getByLabel(/search schools/i).first()
    await search.fill('IB')
    await page.getByRole('button', { name: /search/i }).first().click()
    await expect(page).toHaveURL(/schools/)
  })

  test('a filter applies while entrance animations are running', async ({ page }) => {
    await page.goto('schools')
    // Let the entrance animation finish before measuring: this test is about a
    // click landing, not about how many cards exist a frame into a reveal.
    await page.locator('a[href*="/schools/"]').first().waitFor()
    const before = await page.locator('a[href*="/schools/"]').count()

    const box = page.getByRole('checkbox', { name: /boys/i }).first()
    await box.click()

    // The URL is where the filter state lives, so it is the honest assertion:
    // if the click was swallowed by a transition, this never updates.
    await expect(box).toHaveAttribute('aria-checked', 'true')
    await expect(page).toHaveURL(/gender=/i)

    const after = await page.locator('a[href*="/schools/"]').count()
    expect(after).toBeGreaterThan(0)
    expect(before).toBeGreaterThanOrEqual(after)
  })

  test('compare still works with FLIP enabled', async ({ page }) => {
    await page.goto('schools')
    // Accessible names come from the toggles themselves: "Add <school> to
    // comparison". Matching /compare/ would never resolve, because the label is
    // "comparison" — a mistake this spec made once, and CI caught.
    const add = page.getByRole('button', { name: /add .* to comparison/i })
    await add.first().click()
    await add.nth(1).click()

    await page.getByRole('link', { name: /compare now/i }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/compare/i)
    await expect(page.getByRole('table')).toBeVisible()
  })

  test('the quiz can be completed and shows a result', async ({ page }) => {
    await page.goto('quiz')
    for (let step = 0; step < 6; step += 1) {
      const next = page.getByRole('button', { name: /next|see|show|finish/i }).first()
      if (await next.isVisible().catch(() => false)) {
        const radio = page.getByRole('radio').first()
        if (await radio.isVisible().catch(() => false)) await radio.check({ force: true })
        await next.click()
      }
    }
    await expect(page.getByText(/match|score|%|out of/i).first()).toBeVisible()
  })

  test('the split headings render with real spaces between the words', async ({ page }) => {
    await page.goto('')

    // `innerText` is layout-aware, and that is the whole point: the words are
    // per-word masks with `overflow: hidden`, and a space placed *inside* a mask
    // is clipped. This heading shipped as
    // "Chooseaboardingschoolwithfewerguesses." while textContent and the DOM
    // looked perfect, so textContent-based assertions cannot catch it.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Choose a boarding school with fewer guesses.',
      { useInnerText: true },
    )

    // The same component renders the "how it works" heading further down.
    await expect(
      page.getByRole('heading', { level: 2, name: /five steps/i }).first(),
    ).toHaveText('Five steps, and no enquiry leaves the building until it is saved', {
      useInnerText: true,
    })
  })

  test('the layout does not scroll sideways', async ({ page }) => {
    for (const path of ['', 'schools', 'quiz', 'compare', 'about']) {
      await page.goto(path)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, `horizontal overflow on /${path}`).toBeLessThanOrEqual(1)
    }
  })
})


test('the walking figure is driven by the scroll position', async ({ page }) => {
  // A wide screen with motion on gets the pinned horizontal rail instead, which
  // has no walker; the vertical story — and the figure — is the phone layout.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('')

  const walker = page.locator('[data-testid="walking-journey"] > div').first()
  await page.locator('[data-testid="walking-journey"]').scrollIntoViewIfNeeded()
  await expect(walker).toBeAttached()

  const before = await walker.evaluate((element) => getComputedStyle(element).transform)
  await page.evaluate(() => window.scrollBy(0, 900))
  await page.waitForTimeout(400)
  const after = await walker.evaluate((element) => getComputedStyle(element).transform)

  // Scroll-linked, so a scroll must move it; and it must not be a loop, so the
  // position has to stay put when the scroll stops.
  expect(after).not.toBe(before)
  await page.waitForTimeout(400)
  const settled = await walker.evaluate((element) => getComputedStyle(element).transform)
  expect(settled).toBe(after)
})
