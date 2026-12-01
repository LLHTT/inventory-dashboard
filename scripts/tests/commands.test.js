import { describe, expect, it } from 'vitest';
import { baselineCommands, isAllowed } from '../lib/commands.js';

const steps = ['pnpm typecheck', 'pnpm lint', 'pnpm arch', 'pnpm test', 'pnpm check:ac'];

describe('violation commands', () => {
  it.each([
    ...steps,
    'pnpm test apps/web/test/gallery.test.tsx',
    'pnpm test packages/mock-api/test/config.test.ts scripts/tests/__violation__.test.js',
    'pnpm test:e2e',
    'pnpm test:e2e a11y',
    'pnpm test:visual',
    'pnpm test:api',
    'pnpm test:smoke',
  ])('accepts "%s"', (command) => {
    expect(isAllowed(command, steps)).toBe(true);
  });

  it.each([
    // An option could change what counts as a failure.
    'pnpm test --passWithNoTests',
    'pnpm test apps/web/test/gallery.test.tsx -t nothing',
    'pnpm test apps/web/test/gallery.test.tsx --exclude=x.test.ts',
    // Only test files narrow a run.
    'pnpm test apps/web',
    'pnpm test gallery',
    'pnpm test ',
    'pnpm test apps/web/test/gallery.test.tsx || true',
    'pnpm test x.test.ts;true',
    'pnpm test $(true).test.ts',
    // Only the test step can be narrowed.
    'pnpm lint apps/web/test/gallery.test.tsx',
    'pnpm test:unit apps/web/test/gallery.test.tsx',
    'pnpm build',
    // A narrowed database run is not needed by any case.
    'pnpm test:api apps/api/test/integration/health.test.ts',
    'pnpm test:api --passWithNoTests',
    'pnpm test:smoke J1',
    'true',
  ])('refuses "%s"', (command) => {
    expect(isAllowed(command, steps)).toBe(false);
  });

  it('refuses a narrowed test command when the check does not run the tests', () => {
    expect(isAllowed('pnpm test a.test.ts', ['pnpm lint'])).toBe(false);
  });

  it('confirms the full check first, then each command outside it', () => {
    const cases = [
      { command: 'pnpm test a.test.ts' },
      { command: 'pnpm lint' },
      { command: 'pnpm test:e2e a11y' },
      { command: 'pnpm test:e2e a11y' },
      { command: 'pnpm test:visual' },
      { command: 'pnpm test:api' },
      { command: 'pnpm test:smoke' },
    ];

    expect(baselineCommands(cases)).toEqual([
      'pnpm check',
      'pnpm test:e2e a11y',
      'pnpm test:visual',
      'pnpm test:api',
      'pnpm test:smoke',
    ]);
  });
});
