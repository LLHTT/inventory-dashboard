// The backend tests that need the database: `pnpm test:api`.
import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// DB_PORT and TEST_DATABASE_URL may come from the local settings.
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  test: {
    // A focused test would silently stop the others from running.
    allowOnly: false,
    name: 'api',
    environment: 'node',
    include: ['apps/api/test/integration/**/*.test.ts'],
    globalSetup: ['apps/api/test/integration/globalSetup.ts'],
    // One database, so one file at a time.
    fileParallelism: false,
  },
});
