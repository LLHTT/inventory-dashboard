import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4174';

// Images from any other browser would not match the approved ones.
const wsEndpoint = process.env.VISUAL_WS_ENDPOINT;
if (!wsEndpoint) throw new Error('Run the visual tests with "pnpm test:visual".');

export default defineConfig({
  testDir: 'apps/web/e2e/visual',
  outputDir: 'test-results/visual',
  // No platform suffix: the browser is always the same container.
  snapshotPathTemplate: '{testDir}/../__screenshots__/{arg}{ext}',
  // Only "pnpm test:visual:update" writes images.
  updateSnapshots: 'none',
  forbidOnly: true,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/visual' }]],
  use: {
    baseURL: url,
    trace: 'retain-on-failure',
    // The container reaches the preview server on this machine through the connection.
    connectOptions: { wsEndpoint, exposeNetwork: '<loopback>' },
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [{ name: 'chromium', use: devices['Desktop Chrome'] }],
  webServer: {
    command:
      'pnpm --filter web build:mock && ' +
      'pnpm --filter web preview --mode mock --outDir dist/mock --port 4174 --strictPort',
    url,
    reuseExistingServer: false,
  },
});
