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
    // The site's animation layer is decoration and is switched off by this
    // preference anyway, so the smoke suite reads pages instead of racing a
    // 1.8s opening sequence. The motion itself is covered by
    // components/motion/OpeningSequence.test.tsx and lib/viewTransition.test.ts.
    reducedMotion: 'reduce',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}${BASE}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
