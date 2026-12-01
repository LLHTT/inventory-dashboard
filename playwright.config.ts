import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173';

export default defineConfig({
  testDir: 'apps/web/e2e',
  // These have their own: playwright.visual.config.ts and playwright.smoke.config.ts.
  testIgnore: ['visual/**', 'smoke/**'],
  forbidOnly: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  // Tests always run against a fresh build, with the mock in place of the API.
  webServer: {
    command:
      'pnpm --filter web build:mock && ' +
      'pnpm --filter web preview --mode mock --outDir dist-mock --port 4173 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
