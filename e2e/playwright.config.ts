import { defineConfig, devices } from '@playwright/test';

const TIP_WEB_URL = process.env.TIP_WEB_URL ?? 'http://localhost:3000';

// The stack is already up (docker compose); this suite only drives the browser.
export default defineConfig({
  testDir: './tests',
  // A webhook retry backs off 10 s; the result page's own 30 s wait must fit inside the test.
  timeout: 60_000,
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: TIP_WEB_URL,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'mobile',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
});
