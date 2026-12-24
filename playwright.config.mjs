import { defineConfig, devices } from '@playwright/test'

// PORT moves the app when 3002 is taken.
const port = Number(process.env.PORT) || 3002

export default defineConfig({
  testDir: 'test',
  testMatch: '*.spec.mjs',
  use: { baseURL: `http://127.0.0.1:${port}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // With no Drupal named, the dev server starts the Umami mock itself.
  webServer: {
    command: `npm run dev -- --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
  },
})
