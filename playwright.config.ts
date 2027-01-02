import { defineConfig, devices } from '@playwright/test'

/**
 * End-to-end tests run against the dev server on a port of their own, so they
 * never collide with a preview or a build being inspected by hand.
 *
 * In this sandbox the browser binaries could not be downloaded, so these specs
 * were written but not executed here. They are the suite CI runs (`npm run
 * test:e2e`), and nothing in this repository claims they passed locally.
 */
const PORT = 5175
const BASE = `/boardingedu-prototype/`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  // 'github' turns each failure into a check-run annotation, which is the only
  // failure detail that survives when the Actions log and the HTML report are
  // not reachable from the machine that has to fix the test.
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}${BASE}`,
    trace: 'on-first-retry',
  },
  /**
   * Both motion modes are exercised, in separate projects:
   *
   *  - `chromium` and `mobile` run the functional suite with reduced motion
   *    forced. That predates the motion layer and keeps those specs about pages
   *    rather than about decoration.
   *  - `motion-on` runs the same journeys with animations enabled, including the
   *    once-per-session opening panel. If an animation ever breaks navigation,
   *    filtering, compare or the quiz, this project fails while the reduced-motion
   *    ones still pass — which is the bug this project exists to catch.
   */
  projects: [
    {
      name: 'chromium',
      testIgnore: [/motion\.spec\.ts/, /mobile\.spec\.ts/],
      use: { ...devices['Desktop Chrome'], reducedMotion: 'reduce' },
    },
    {
      name: 'mobile',
      testIgnore: [/motion\.spec\.ts/, /mobile\.spec\.ts/],
      use: { ...devices['Pixel 7'], reducedMotion: 'reduce' },
    },
    {
      name: 'motion-on',
      testMatch: /motion\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], reducedMotion: 'no-preference' },
    },
    {
      // Sets its own viewport per test, so it runs once rather than per device.
      name: 'mobile-viewports',
      testMatch: /mobile\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], reducedMotion: 'reduce' },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}${BASE}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
