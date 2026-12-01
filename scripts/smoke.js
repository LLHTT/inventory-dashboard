// Builds and starts the whole system in containers of its own, runs journeys J1 and J2
// against it, and removes it with its database. The development containers and their data
// are another project, and are not touched.
import { spawnSync } from 'node:child_process';
import { root } from './lib/files.js';

const PROJECT = 'inventory-smoke';
const WEB_PORT = process.env.SMOKE_WEB_PORT || '8089';
const env = {
  ...process.env,
  WEB_PORT,
  DB_PORT: process.env.SMOKE_DB_PORT || '5489',
  PROXY_SUBNET: '172.31.252.0/24',
  PROXY_ADDRESS: '172.31.252.10',
};

const run = (command, args, options = {}) =>
  spawnSync(command, args, { cwd: root, env, stdio: 'inherit', ...options });
const compose = (...args) => run('docker', ['compose', '--project-name', PROJECT, ...args]);

if (run('docker', ['info'], { stdio: 'ignore' }).status !== 0) {
  console.error(
    'The smoke tests need Docker, and it is not available.\n' +
      'Start a Docker engine, such as Colima (colima start) or Docker Desktop, then run the\n' +
      'command again.',
  );
  process.exit(1);
}

// Removes the containers and the database of this project only.
const remove = () => compose('down', '--volumes', '--remove-orphans');
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    remove();
    process.exit(1);
  });
}

let status = 1;
try {
  // Left over from an interrupted run, the database would not be empty.
  remove();
  if (compose('up', '--build', '--detach', '--wait', '--wait-timeout', '300').status === 0) {
    status = run('pnpm', ['exec', 'playwright', 'test', '--config', 'playwright.smoke.config.ts'], {
      env: { ...env, SMOKE_URL: `http://127.0.0.1:${WEB_PORT}` },
    }).status;
  }
  if (status !== 0) compose('logs', '--no-color', '--tail', '100');
} finally {
  remove();
}
process.exit(status ?? 1);
