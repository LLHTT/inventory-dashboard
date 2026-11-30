// Runs the visual tests with the browser in the pinned Playwright container, so images
// render the same on every machine. The test runner and the app stay on the host.
import { spawn, spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { root } from './lib/files.js';

const require = createRequire(import.meta.url);
const packageFrom = (from, name) => createRequire(from).resolve(`${name}/package.json`);

const testPackage = require.resolve('@playwright/test/package.json');
const { version } = require(testPackage);
const core = dirname(
  realpathSync(packageFrom(packageFrom(testPackage, 'playwright'), 'playwright-core')),
);
const image = `mcr.microsoft.com/playwright:v${version}-noble`;
const container = `inventory-visual-${process.pid}`;

const docker = (...args) => spawnSync('docker', args, { encoding: 'utf8' });

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (docker('info').status !== 0) {
  fail(
    'The visual tests need Docker, and it is not available.\n' +
      'Start a Docker engine, such as Colima (colima start) or Docker Desktop, then run the\n' +
      'command again.',
  );
}

let removed = false;
function remove() {
  if (!removed) docker('rm', '--force', container);
  removed = true;
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    remove();
    process.exit(1);
  });
}
process.on('exit', remove);

console.log(`Starting ${image} (the first run downloads it)…`);
const started = spawnSync(
  'docker',
  [
    'run',
    '--detach',
    '--init',
    '--name',
    container,
    // One architecture everywhere, so an Arm machine renders like CI.
    '--platform',
    'linux/amd64',
    // Reachable from this machine only.
    '--publish',
    '127.0.0.1::3000',
    '--volume',
    `${core}:/playwright-core:ro`,
    image,
    'node',
    '/playwright-core/cli.js',
    'run-server',
    '--port',
    '3000',
    '--host',
    '0.0.0.0',
  ],
  { stdio: ['ignore', 'ignore', 'inherit'] },
);
if (started.status !== 0) fail('The browser container could not start.');

const deadline = Date.now() + 60_000;
while (!docker('logs', container).stdout.includes('Listening on')) {
  const running = docker('inspect', '--format', '{{.State.Running}}', container);
  if (running.stdout.trim() !== 'true' || Date.now() > deadline) {
    const logs = docker('logs', container);
    fail(`The browser server did not start.\n${logs.stdout}${logs.stderr}`);
  }
  await sleep(250);
}
const address = docker('port', container, '3000/tcp').stdout.split('\n')[0].trim();

const tests = spawn(
  'pnpm',
  ['exec', 'playwright', 'test', '--config', 'playwright.visual.config.ts', ...process.argv.slice(2)],
  {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, VISUAL_WS_ENDPOINT: `ws://${address}/` },
  },
);
tests.on('close', (status) => process.exit(status ?? 1));
