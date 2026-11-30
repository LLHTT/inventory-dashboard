// Runs every lint step, so one failure does not hide another.
import { spawnSync } from 'node:child_process';
import { root } from './lib/files.js';

const steps = [
  ['eslint', ['.', '--max-warnings', '0']],
  ['node', ['scripts/checks/raw-values.js']],
  ['node', ['scripts/checks/disabled-checks.js']],
  ['node', ['scripts/checks/ds-complete.js']],
  ['node', ['scripts/checks/worker-file.js']],
];

const failed = steps.filter(
  ([command, args]) => spawnSync(command, args, { cwd: root, stdio: 'inherit' }).status !== 0,
);
process.exitCode = failed.length ? 1 : 0;
