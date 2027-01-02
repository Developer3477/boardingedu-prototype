import { expect, test, type Page } from '@playwright/test'

/**
 * The public site is the part of this project that has to work with no Supabase,
 * no account and no JavaScript framework warm-up. These specs walk the paths a
 * stranger would take on first contact.
 *
 * They run twice: once as Desktop Chrome and once as a Pixel 7. Two helpers below
 * exist because the phone layout is not the desktop layout with narrower columns.
 */

// The opening sequence is once per session and dismissible; skipping it keeps
// the specs about the pages rather than about decoration.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('boardingedu-one:opening-shown:v1', '1')
  })
})

/**
 * Filters are an `<aside>` sidebar from 1024px up and a right-hand dialog below
 * it (SchoolsPage: `hidden lg:block` vs `lg:hidden` + Dialog). On a phone the
 * checkboxes do not exist until the Filters button has been used, so the first
 * version of this spec could only ever pass on the desktop project.
 */
async function filterCheckbox(page: Page, name: RegExp) {
  const checkbox = page.getByRole('checkbox', { name })
  if (!(await checkbox.isVisible())) {
    await page.getByRole('button', { name: /filters/i }).click()
  }
  return checkbox
}

/** The slugs of the first two schools on the directory, in card order. */
async function firstTwoSchoolSlugs(page: Page) {
  // evaluateAll does not auto-wait, and the list is client-rendered.
  await page.locator('a[href*="/schools/"]').first().waitFor()
  const slugs = await page.locator('a[href*="/schools/"]').evaluateAll((links) =>
    links
      .map((link) => (link as HTMLAnchorElement).pathname.split('/').filter(Boolean).pop() ?? '')
      .filter((slug) => slug !== '' && slug !== 'schools'),
  )
  return [...new Set(slugs)].slice(0, 2)
}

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

  // click() rather than check(): check() also asserts the widget's own state, and
  // the thing this spec is about is the address bar.
  const cambridge = await filterCheckbox(page, /Cambridge/i)
  await cambridge.click()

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
  // This suite runs the dev server with no Supabase configuration, so the
  // enquiry screen legitimately says accounts are off instead of showing a form.
  // Both are correct; a blank screen is not.
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    /enquir|accounts are not switched on/i,
  )
})

test('the quiz scores every school and shows the arithmetic', async ({ page }) => {
  await page.goto('quiz')
  await page.getByLabel(/class you are asking about/i).selectOption('7')

  await expect(page).toHaveURL(/class=7/)
  await expect(page.getByText(/schools scored/i)).toBeVisible()
  await expect(page.getByText('Points for').first()).toBeVisible()
})

test('two schools can be compared and the link shared', async ({ page, context, browser }) => {
  await page.goto('schools')
  const slugs = await firstTwoSchoolSlugs(page)
  expect(slugs).toHaveLength(2)

  await page.getByRole('button', { name: /add .* to comparison/i }).first().click()
  await page.getByRole('button', { name: /add .* to comparison/i }).nth(1).click()

  await page.getByRole('link', { name: /compare now/i }).click()
  await expect(page.getByRole('table')).toBeVisible()

  // Clicking the share button only reaches the "Link copied" state once
  // navigator.clipboard.writeText has resolved, so the label is a stronger
  // signal than reading the clipboard back (which headless browsers refuse
  // without extra permissions, and which made this spec fail for reasons that
  // had nothing to do with sharing).
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: /share this comparison/i }).click()
  await expect(page.getByRole('button', { name: /link copied/i })).toBeVisible()

  // A clean profile with an empty compare list, opening the shared address:
  // the same two schools, and a status line that says where they came from.
  const freshContext = await browser.newContext()
  try {
    const freshPage = await freshContext.newPage()
    const sharePath = `compare?schools=${encodeURIComponent(slugs.join(','))}`
    await freshPage.goto(new URL(sharePath, page.url()).toString())

    await expect(freshPage.getByRole('table')).toBeVisible()
    await expect(freshPage.getByRole('status')).toContainText(/shared link/i)
  } finally {
    await freshContext.close()
  }
})

test('a URL that is not a page gets the not-found screen, not a blank one', async ({ page }) => {
  await page.goto('this-page-does-not-exist')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/does not exist|not found|not a page/i)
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
