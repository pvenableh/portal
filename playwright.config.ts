import { defineConfig, devices } from '@playwright/test'

// Signed-out smoke tests against a production build served by Nitro's node server (no Vercel). `pnpm test:e2e` builds
// first; E2E_BASE_URL points the tests at an already running server instead. Public pages read the live Directus
// (manage.so-tier.com) as the public role, so no secret is needed. DIRECTUS_SERVER_TOKEN is blanked for the server
// unless E2E_USE_SERVER_TOKEN=1, so a test can never write a search miss to production.
const port = Number(process.env.E2E_PORT || 3300)
const baseURL = process.env.E2E_BASE_URL || `http://localhost:${port}`

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL, trace: 'retain-on-failure', reducedMotion: 'reduce' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'node .output/server/index.mjs',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
        env: {
          PORT: String(port),
          NUXT_SESSION_PASSWORD: process.env.NUXT_SESSION_PASSWORD || 'e2e-only-session-password-0123456789abcdef',
          DIRECTUS_SERVER_TOKEN: process.env.E2E_USE_SERVER_TOKEN === '1' ? (process.env.DIRECTUS_SERVER_TOKEN ?? '') : '',
          ANTHROPIC_API_KEY: '',
        },
      },
})
