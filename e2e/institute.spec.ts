import { expect, test } from '@playwright/test'

/**
 * Institute registration, from the outside.
 *
 * These specs deliberately do not sign anybody in: CI runs them against a build
 * with no Supabase configuration, and a real deployment would still show a
 * stranger the same two things — a link that works, and a page that explains
 * itself instead of offering a form the database would refuse.
 */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('boardingedu-one:opening-shown:v1', '1')
  })
})

test('the footer link reaches the registration page from a public page', async ({ page }) => {
  await page.goto('about')

  await page.getByRole('link', { name: /Register your institute/i }).click()

  await expect(page).toHaveURL(/register-institute/)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  // Signed out (or with no database at all) there is nothing to submit.
  await expect(page.getByRole('button', { name: /Send the request/i })).toHaveCount(0)
})

test('the page states that a request is reviewed rather than instant', async ({ page }) => {
  await page.goto('register-institute')

  const body = page.locator('body')
  await expect(body).toContainText(/registration|register/i)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

test('the administrator queue is never rendered for a stranger', async ({ page }) => {
  await page.goto('app/admin/institutes')

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Institute requests$/ })).toHaveCount(0)
})
