// Builds and starts the whole system in containers of its own, runs journeys J1 and J2
// against it, and removes it with its database. The development containers and their data
// are another project, and are not touched.
import { spawn, spawnSync } from 'node:child_process';
import { root } from './lib/files.js';

const PROJECT = 'inventory-smoke';
const WEB_PORT = process.env.SMOKE_WEB_PORT || '8089';
const env = {
  ...process.env,
  WEB_PORT,
  DB_PORT: process.env.SMOKE_DB_PORT || '5489',
  PROXY_SUBNET: process.env.SMOKE_PROXY_SUBNET || '172.31.252.0/24',
  PROXY_ADDRESS: process.env.SMOKE_PROXY_ADDRESS || '172.31.252.10',
};
const composeArgs = (args) => ['compose', '--project-name', PROJECT, ...args];

if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) {
  console.error(
    'The smoke tests need Docker, and it is not available.\n' +
      'Start a Docker engine, such as Colima (colima start) or Docker Desktop, then run the\n' +
      'command again.',
  );
  process.exit(1);
}

// Removes the containers and the database of this project only. Not interruptible.
const remove = () =>
  spawnSync('docker', composeArgs(['down', '--volumes', '--remove-orphans']), {
    cwd: root,
    env,
    stdio: 'inherit',
  });

// Run without blocking, so that a signal is heard while a command runs.
let child;
function run(command, args, extra = {}) {
  return new Promise((done) => {
    child = spawn(command, args, { cwd: root, env: { ...env, ...extra }, stdio: 'inherit' });
    child.on('close', (status) => done(status ?? 1));
  });
}
const compose = (...args) => run('docker', composeArgs(args));

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => {
    child?.kill('SIGTERM');
    remove();
    process.exit(1);
  });
}

// Left over from an interrupted run, the database would not be empty.
remove();
let status = await compose('up', '--build', '--detach', '--wait', '--wait-timeout', '300');
if (status === 0) {
  status = await run(
    'pnpm',
    ['exec', 'playwright', 'test', '--config', 'playwright.smoke.config.ts'],
    { SMOKE_URL: `http://127.0.0.1:${WEB_PORT}` },
  );
}
if (status !== 0) await compose('logs', '--no-color', '--tail', '100');
remove();
process.exit(status);
