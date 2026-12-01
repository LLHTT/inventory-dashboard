// Builds and starts the whole system in containers of its own, runs journeys J1 and J2
// against it, and removes it with its database. The development containers and their data
// are another project, and are not touched.
import { spawn, spawnSync } from 'node:child_process';
import { root } from './lib/files.js';

const PROJECT = 'inventory-smoke';
const { SMOKE_PROXY_SUBNET: subnet, SMOKE_PROXY_ADDRESS: address } = process.env;
// One without the other would name an address outside the network.
if (Boolean(subnet) !== Boolean(address)) {
  console.error('Set SMOKE_PROXY_SUBNET and SMOKE_PROXY_ADDRESS together.');
  process.exit(1);
}
const WEB_PORT = process.env.SMOKE_WEB_PORT || '8089';
const env = {
  ...process.env,
  WEB_PORT,
  DB_PORT: process.env.SMOKE_DB_PORT || '5489',
  PROXY_SUBNET: subnet || '172.31.252.0/24',
  PROXY_ADDRESS: address || '172.31.252.10',
};

if (spawnSync('docker', ['info'], { stdio: 'ignore' }).status !== 0) {
  console.error(
    'The smoke tests need Docker, and it is not available.\n' +
      'Start a Docker engine, such as Colima (colima start) or Docker Desktop, then run the\n' +
      'command again.',
  );
  process.exit(1);
}

/** The exit status of a command; one that cannot start has failed. */
function run(command, args, { extra = {}, detached = false } = {}) {
  const child = spawn(command, args, {
    cwd: root,
    env: { ...env, ...extra },
    stdio: 'inherit',
    detached,
  });
  const ended = new Promise((done) => {
    child.on('error', (error) => {
      console.error(error.message);
      done(1);
    });
    child.on('close', (status) => done(status ?? 1));
  });
  return { child, ended };
}

const compose = (args, options) =>
  run('docker', ['compose', '--project-name', PROJECT, ...args], options);

// Removes the containers and the database of this project only. It runs apart from the
// terminal, so that pressing Ctrl+C again does not cancel it.
const remove = () =>
  compose(['down', '--volumes', '--remove-orphans'], { detached: true }).ended;

// A signal stops the running command. The removal then follows, once that command has
// ended and can create nothing more.
let interrupted = false;
let current;
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => {
    interrupted = true;
    current?.kill('SIGTERM');
  });
}

/** Runs one step of the test, unless it was interrupted. */
async function step(start) {
  if (interrupted) return 1;
  const { child, ended } = start();
  current = child;
  const status = await ended;
  current = undefined;
  return interrupted ? 1 : status;
}

// Left over from an interrupted run, the database would not be empty.
await remove();
let status = await step(() =>
  compose(['up', '--build', '--detach', '--wait', '--wait-timeout', '300']),
);
if (status === 0) {
  status = await step(() =>
    run('pnpm', ['exec', 'playwright', 'test', '--config', 'playwright.smoke.config.ts'], {
      extra: { SMOKE_URL: `http://127.0.0.1:${WEB_PORT}` },
    }),
  );
}
if (status !== 0) await step(() => compose(['logs', '--no-color', '--tail', '100']));
if ((await remove()) !== 0) {
  console.error(`The containers of the project ${PROJECT} could not be removed.`);
  status = 1;
}
process.exit(status);
