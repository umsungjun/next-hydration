import { defineConfig, devices } from '@playwright/test';

// The server runs in UTC and en-US. A different browser locale and time zone reproduce the mismatches real visitors get.
const visitor = { locale: 'de-DE', timezoneId: 'Asia/Seoul' };
const baseURL = `http://localhost:${process.env.PORT ?? 3012}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...visitor } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], ...visitor } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], ...visitor } },
  ],
  webServer: [
    {
      command: 'pnpm --dir examples/nextjs start',
      url: `${baseURL}/shell/clean`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'node website/serve.mjs',
      env: { PORT: '3013' },
      url: 'http://localhost:3013/next-hydration/',
      reuseExistingServer: !process.env.CI,
    },
  ],
});
