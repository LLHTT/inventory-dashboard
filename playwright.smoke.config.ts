// Journeys J1 and J2 against the containers: the real web server, API and database.
import { defineConfig, devices } from '@playwright/test';

// `pnpm test:smoke` starts the containers and says where they listen.
const url = process.env.SMOKE_URL;
if (!url) throw new Error('Run the smoke tests with "pnpm test:smoke".');

export default defineConfig({
  testDir: 'apps/web/e2e/smoke',
  outputDir: 'test-results/smoke',
  forbidOnly: true,
  // The journeys share one database.
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/smoke' }]],
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
});
