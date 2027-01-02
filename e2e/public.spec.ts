import { expect, test } from '@playwright/test'

/**
 * The public site is the part of this project that has to work with no Supabase,
 * no account and no JavaScript framework warm-up. These specs walk the paths a
 * stranger would take on first contact.
 */

// The opening sequence is once per session and dismissible; skipping it keeps
// the specs about the pages rather than about decoration.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('boardingedu-one:opening-shown:v1', '1')
  })
})

test('home page states what this is, and that the schools are fictional', async ({ page }) => {
  await page.goto('')
  await expect(page).toHaveTitle(/BoardingEdu One/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/boarding school/i)
  await expect(page.getByText(/every school, fee and date is fictional/i).first()).toBeVisible()
})

test('the skip link is the first thing a keyboard user can reach', async ({ page }) => {
  await page.goto('')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: /skip to content/i })).toBeFocused()
})

test('filtering the directory changes the URL, so the view can be shared', async ({ page }) => {
  await page.goto('schools')
  const before = await page.getByTestId('result-count').innerText()

  await page.getByRole('checkbox', { name: /Cambridge/i }).check()
  await expect(page).toHaveURL(/board=Cambridge/)
  await expect(page.getByTestId('result-count')).not.toHaveText(before)
})

test('a school profile opens from the directory and offers a real enquiry', async ({ page }) => {
  await page.goto('schools')
  await page.getByRole('link', { name: /Kaveri Valley/i }).first().click()

  await expect(page).toHaveURL(/\/schools\/kaveri-valley-international-school$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/Kaveri Valley/i)

  await page.getByRole('link', { name: /send an enquiry/i }).first().click()
  await expect(page).toHaveURL(/\/enquiry\//)
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/enquir/i)
})

test('the quiz scores every school and shows the arithmetic', async ({ page }) => {
  await page.goto('quiz')
  await page.getByLabel(/class you are asking about/i).selectOption('7')

  await expect(page).toHaveURL(/class=7/)
  await expect(page.getByText(/schools scored/i)).toBeVisible()
  await expect(page.getByText('Points for').first()).toBeVisible()
})

test('two schools can be compared and the link shared', async ({ page, context }) => {
  await page.goto('schools')
  await page.getByRole('button', { name: /add .* to comparison/i }).first().click()
  await page.getByRole('button', { name: /add .* to comparison/i }).nth(1).click()

  await page.getByRole('link', { name: /compare now/i }).click()
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByRole('button', { name: /share this comparison/i })).toBeVisible()

  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: /share this comparison/i }).click()
  const shared = await page.evaluate(() => navigator.clipboard.readText())

  // Opening the shared link in a clean browser profile shows the same two schools.
  const fresh = await context.newPage()
  await fresh.goto(shared.replace(/^https?:\/\/[^/]+/, ''))
  await expect(fresh.getByRole('table')).toBeVisible()
  await expect(fresh.getByRole('status')).toContainText(/shared link/i)
})

test('a URL that is not a page gets the not-found screen, not a blank one', async ({ page }) => {
  await page.goto('this-page-does-not-exist')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/not found|not a page/i)
})

test('every public page has its own title and description', async ({ page }) => {
  const routes = ['', 'schools', 'quiz', 'compare', 'about']
  const seen = new Set<string>()

  for (const route of routes) {
    await page.goto(route)
    const title = await page.title()
    expect(title.length).toBeGreaterThan(10)
    expect(seen.has(title)).toBe(false)
    seen.add(title)

    const description = await page.locator('meta[name="description"]').getAttribute('content')
    expect(description?.length ?? 0).toBeGreaterThan(60)
  }
})
