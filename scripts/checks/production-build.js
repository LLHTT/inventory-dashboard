// The app that is run holds no mock (docs/adr/0013): builds it for production and reads it.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { isMain, report, root } from '../lib/files.js';

const WORKER = 'mockServiceWorker.js';
// Names that minification keeps, found only in the mock and its data.
const MARKS = [
  'inventoryMock',
  'inventory-mock:',
  WORKER,
  'SYNTHDUPLICATE',
  'passwordDigest',
];

/** One finding for each file of a build that belongs to the mock. */
export function findMock(files) {
  if (!files.length) return ['C-57: the production build holds no file'];
  return files.flatMap(({ path, text }) => {
    if (path.endsWith(WORKER)) {
      return [`C-57: ${path}: the mock’s service worker is in the production build`];
    }
    const mark = MARKS.find((entry) => text.includes(entry));
    return mark ? [`C-57: ${path}: mock code in the production build ("${mark}")`] : [];
  });
}

if (isMain(import.meta.url)) {
  // Its own directory, so that no other build is touched.
  const output = join(root, 'apps/web/dist-check');
  const built = spawnSync(
    'pnpm',
    ['--filter', 'web', 'exec', 'vite', 'build', '--outDir', 'dist-check', '--logLevel', 'warn'],
    { cwd: root, stdio: 'inherit' },
  );
  if (built.status !== 0) {
    report('Production build', ['C-57: the production build failed']);
  } else {
    const files = readdirSync(output, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const file = join(entry.parentPath, entry.name);
        return { path: relative(output, file), text: readFileSync(file, 'utf8') };
      });
    report('Production build', findMock(files));
  }
  rmSync(output, { recursive: true, force: true });
}
