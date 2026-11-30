import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 3,
  timeout: 35_000,
  expect: { timeout: 10_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    actionTimeout: 10_000,
    trace: 'on-first-retry',
    headless: true,
  },
  webServer: {
    command: 'pnpm --filter ./website-app exec vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/markdown-explorer/landing.html',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
