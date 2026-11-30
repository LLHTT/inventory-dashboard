import { describe, expect, it } from 'vitest';
import { findDisabledChecks } from '../checks/disabled-checks.js';

// Built from parts so the scan does not flag this file.
const comments = [
  `// ${'eslint'}-disable-next-line`,
  `/* ${'eslint'} no-console: off */`,
  `// ${'@ts'}-ignore`,
  `// ${'@ts'}-nocheck`,
  `// ${'@ts'}-expect-error`,
  `depcruise --${'ignore'}-known`,
];

describe('disabled checks', () => {
  it.each(comments)('reports %s', (comment) => {
    expect(findDisabledChecks('apps/web/src/x.ts', comment)).toHaveLength(1);
  });

  it('skips only the generated worker file', () => {
    const worker = 'apps/web/public/mockServiceWorker.js';
    expect(findDisabledChecks(worker, comments[0])).toEqual([]);
    expect(findDisabledChecks('apps/web/public/other.js', comments[0])).toHaveLength(1);
  });
});
