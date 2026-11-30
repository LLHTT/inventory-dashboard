// The generated mock worker is skipped by lint, so it must match the installed copy.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { isMain, report, root } from '../lib/files.js';

const FILE = 'apps/web/public/mockServiceWorker.js';

export function compareWorker(actual, expected) {
  return actual === expected
    ? []
    : [`worker-file: ${FILE} differs from the installed MSW copy. Run msw init again.`];
}

if (isMain(import.meta.url)) {
  const require = createRequire(resolve(root, 'apps/web/package.json'));
  report(
    'Mock worker file',
    compareWorker(
      readFileSync(resolve(root, FILE), 'utf8'),
      readFileSync(require.resolve('msw/mockServiceWorker.js'), 'utf8'),
    ),
  );
}
