import { expect, test } from '@playwright/test'

/**
 * Theme, navigation and the walking journey, in a real browser.
 *
 * These run in both the desktop and the Pixel 7 projects (which force reduced
 * motion): the theme is not a motion feature, so it has to work with motion off.
 */

const THEME_KEY = 'boardingedu-theme:v1'

test('follows the operating system until the visitor chooses', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('')

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  // #0b131b — the dark page surface.
  expect(background).toBe('rgb(11, 19, 27)')
})

test('the switch flips the theme, and the choice survives a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  await page.getByRole('button', { name: 'Switch to dark theme' }).first().click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(await page.evaluate((key) => localStorage.getItem(key), THEME_KEY)).toBe('dark')

  // Reload with the OS still light: the stored choice must win, and it must win
  // before the first paint, which is why the assertion is on the attribute.
  await page.reload()
  const themeAtLoad = await page.evaluate(() => document.documentElement.getAttribute('data-theme'))
  expect(themeAtLoad).toBe('dark')
  await expect(page.getByRole('button', { name: 'Switch to light theme' }).first()).toBeVisible()
})

test('the toggle is reachable and labelled on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto('')

  const toggle = page.getByRole('button', { name: /Switch to (dark|light) theme/ }).first()
  await expect(toggle).toBeVisible()

  const box = await toggle.boundingBox()
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(24)
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(24)
})

test('the navigation marks the current page, not just paints it', async ({ page }) => {
  // The pill nav is the wide-screen one; the drawer carries the same links below
  // `lg`, and the mobile-menu spec already walks that path.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('')
  await expect(page.getByRole('navigation', { name: 'Main' }).first().getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')

  await page.goto('schools')
  await expect(
    page.getByRole('navigation', { name: 'Main' }).first().getByRole('link', { name: 'Find schools' }),
  ).toHaveAttribute('aria-current', 'page')
})

test('the header offers one way in, not two', async ({ page }) => {
  // A ghost "Sign in" and the outline pill beside it used to point at the same
  // route, so the header showed the same button twice.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('')

  const banner = page.getByRole('banner')
  await expect(banner.getByRole('link', { name: 'Sign in' })).toHaveCount(1)
  await expect(banner.getByRole('link', { name: 'Dashboard' })).toHaveCount(0)
})

test('reduced motion does not mount the walking figure at all', async ({ page }) => {
  // Both of these projects force `prefers-reduced-motion: reduce`. The walker is
  // decoration, so it is not rendered rather than rendered-and-frozen; the
  // scroll-linked version is asserted in `motion.spec.ts`.
  await page.goto('')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.4))
  await page.waitForTimeout(200)
  expect(await page.locator('[data-testid="walking-journey"]').count()).toBe(0)
})
