// PostToolUse: lints the file an agent just edited and returns any violation to it.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { root } from '../../scripts/lib/files.js';

const SCRIPTS = /\.(?:[cm]?js|tsx?)$/;
const SCANNED = /\.(?:[cm]?js|tsx?|css|html)$|(?:^|\/)package\.json$/;

function main() {
  const file = JSON.parse(readFileSync(0, 'utf8')).tool_input?.file_path;
  if (!file) return 0;
  const path = resolve(root, file);
  const name = relative(root, path);
  const outside = name.startsWith('..') || isAbsolute(name) || name.includes('node_modules');
  if (outside || !SCANNED.test(name) || !existsSync(path)) return 0;

  const steps = [
    ['scripts/checks/raw-values.js', path],
    ['scripts/checks/disabled-checks.js', path],
  ];
  if (SCRIPTS.test(name)) {
    const eslint = join('node_modules', 'eslint', 'bin', 'eslint.js');
    steps.unshift([eslint, '--max-warnings', '0', '--no-warn-ignored', path]);
  }

  const failures = steps
    .map((args) => spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' }))
    .filter((result) => result.status !== 0)
    .map((result) => `${result.stdout}${result.stderr}${result.error?.message ?? ''}`);
  if (!failures.length) return 0;

  console.error(`Lint failed for ${name}:\n${failures.join('\n')}`);
  return 2;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(`The edit hook could not run: ${error.message}`);
  process.exitCode = 2;
}
