import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173';

export default defineConfig({
  testDir: 'apps/web/e2e',
  // They run in a container: playwright.visual.config.ts.
  testIgnore: 'visual/**',
  forbidOnly: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: url, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  // Tests always run against a fresh production build.
  webServer: {
    command: 'pnpm build && pnpm --filter web preview --port 4173 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
