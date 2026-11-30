import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // A focused test would silently stop the others from running.
    allowOnly: false,
    projects: [
      {
        test: {
          name: 'node',
          environment: 'node',
          include: ['packages/*/{src,test}/**/*.test.ts', 'scripts/tests/**/*.test.js'],
        },
      },
      {
        test: {
          name: 'web',
          environment: 'jsdom',
          include: ['apps/web/{src,test}/**/*.test.{ts,tsx}'],
          setupFiles: ['apps/web/test/setup.ts'],
          // Vitest empties stylesheets; tests read this one as text.
          css: { include: [/tokens\.css/] },
        },
      },
    ],
  },
});
