import { expect, test, type Page } from '@playwright/test'

/**
 * The matching page ("Get matched free"), in a real browser.
 *
 * The point of these specs is the part a unit test cannot see: that the
 * photographs on the results really load — `naturalWidth` is zero for a 404 —
 * and that the new answers and actions work on a phone as well as on a desktop.
 */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('boardingedu-one:opening-shown:v1', '1')
  })
})

/** Images that finished but have no pixels: a 404, a blocked host, a bad file. */
async function brokenImageCount(page: Page, selector: string) {
  return page
    .locator(selector)
    .evaluateAll((nodes) =>
      nodes.filter((node) => {
        const image = node as HTMLImageElement
        return image.complete && image.naturalWidth === 0
      }).length,
    )
}

test('the preview cards show real photographs before anything is answered', async ({ page }) => {
  await page.goto('quiz')

  await expect(page.getByRole('heading', { level: 1, name: /answer a few questions/i })).toBeVisible()
  const images = page.locator('ul img')
  await expect(images.first()).toBeVisible()
  await expect(images.first()).toHaveJSProperty('complete', true)
  expect(await brokenImageCount(page, 'ul img')).toBe(0)
})

test('a scored result carries a photograph that loads, and its working', async ({ page }) => {
  await page.goto('quiz?class=7')

  const first = page.locator('ol li').first()
  const image = first.locator('img')
  await expect(image).toBeVisible()
  await expect(image).toHaveJSProperty('complete', true)
  const width = await image.evaluate((node) => (node as HTMLImageElement).naturalWidth)
  expect(width).toBeGreaterThan(0)

  await expect(first.getByText('Points for')).toBeVisible()
  await expect(first.getByText('Against')).toBeVisible()
  await expect(first.getByRole('link', { name: /open the profile/i })).toBeVisible()
})

test('the new answers work, and the summary can take one back out', async ({ page }) => {
  await page.goto('quiz')

  await page.getByLabel(/largest class you want/i).selectOption('20')
  await expect(page.getByText(/schools scored/)).toBeVisible()

  await page.getByLabel(/^state$/i).selectOption({ index: 1 })
  await expect(page.getByRole('button', { name: /remove this answer/i }).first()).toBeVisible()

  await page.getByRole('button', { name: /remove this answer/i }).first().click()
  await expect(page.getByText(/schools scored/)).toBeVisible()
})

test('the top three can be compared, and a result can go straight to an enquiry', async ({ page }) => {
  await page.goto('quiz?class=7')

  await page.getByRole('button', { name: /compare the top three/i }).click()
  await expect(page.getByRole('button', { name: /top three in the compare bar/i })).toBeVisible()
  await expect(page.getByRole('link', { name: /^compare/i }).first()).toBeVisible()

  const enquiry = page.getByRole('link', { name: /send an enquiry/i }).first()
  await expect(enquiry).toHaveAttribute('href', /\/enquiry\//)
})
