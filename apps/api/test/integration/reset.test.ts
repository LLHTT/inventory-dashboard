import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { fakeServer } from '../support/server';
import { openTestDatabase, type TestDatabase } from './support/database';
import { insert } from './support/records';
import { seedHarness } from './support/seed';

const API = fileURLToPath(new URL('../..', import.meta.url));

let db: TestDatabase;
let seed: ReturnType<typeof seedHarness>;
beforeAll(async () => {
  db = await openTestDatabase();
  seed = seedHarness(db.url);
});
beforeEach(async () => {
  await db.empty();
  await seed.load();
  await insert(db.pool, 'session', {
    sid: 'one',
    sess: '{}',
    expires_at: '2027-01-01T00:00:00Z',
  });
});
afterAll(async () => {
  await seed.close();
  await db.close();
});

/** A command as a developer runs it, but with no `.env` file: only these settings. */
function run(command: 'reset' | 'seed', env: Record<string, string>, ...args: string[]) {
  const result = spawnSync(process.execPath, ['--import', 'tsx', `src/cli/${command}.ts`, ...args], {
    cwd: API,
    encoding: 'utf8',
    env: { PATH: process.env.PATH, DATABASE_URL: db.url, ...env },
    timeout: 30_000,
  });
  return { status: result.status, output: result.stdout + result.stderr };
}

const total = async () => Object.values(await db.counts()).reduce((sum, n) => sum + n, 0);

describe('the development reset', () => {
  it('AC-12: in development, empties the database, and the loader then succeeds', async () => {
    const reset = run('reset', { APP_ENV: 'development' });

    expect(reset).toMatchObject({ status: 0 });
    // The target is named, without its password.
    expect(reset.output).toMatch(/Emptying inventory_test on [\w.-]+:\d+/);
    expect(reset.output).not.toContain(new URL(db.url).password + '@');
    expect(await total()).toBe(0);

    const load = run('seed', {});
    expect(load).toMatchObject({ status: 0 });
    expect(load.output).toMatch(/north: \d+ rows received, \d+ stored, \d+ excepted/);
    expect(await db.counts()).toMatchObject({ store: 2, sync_run: 2 });
    // Two child processes start TypeScript cold: slow runners need more than the 5 s default.
  }, 60_000);

  it('names the database the driver will empty, also when the address overrides it', () => {
    const url = new URL(db.url);
    const address = `${url.hostname}:${url.port}`;
    url.hostname = 'ignored.invalid';
    url.port = '1';
    url.search = `host=${address.split(':')[0]}&port=${address.split(':')[1]}`;

    const reset = run('reset', { APP_ENV: 'development', DATABASE_URL: url.href });

    expect(reset).toMatchObject({ status: 0 });
    expect(reset.output).toContain(`Emptying inventory_test on ${address}.`);
  });

  it.each<[string, Record<string, string>]>([
    ['unset', {}],
    ['empty', { APP_ENV: '' }],
    ['test', { APP_ENV: 'test' }],
    ['production', { APP_ENV: 'production' }],
    ['Development', { APP_ENV: 'Development' }],
    ['development with a space', { APP_ENV: 'development ' }],
  ])('AC-12: with the environment %s, refuses and changes nothing', async (_, env) => {
    const before = await db.counts();

    const reset = run('reset', env);

    expect(reset.status).toBe(1);
    expect(reset.output).toMatch(/APP_ENV.*nothing was changed/i);
    expect(await db.counts()).toEqual(before);
  });

  it('AC-12: no application interface can trigger it', async () => {
    const app = await fakeServer();
    await app.ready();

    expect(app.printRoutes({ commonPrefix: false })).not.toMatch(/reset|seed/i);
    for (const url of ['/api/reset', '/api/db/reset', '/api/seed']) {
      expect((await app.inject({ method: 'POST', url })).statusCode).toBe(404);
    }
    await app.close();
  });
});

describe('the seed command', () => {
  it('AC-11: exits with a failure on a loaded database', async () => {
    const before = await db.counts();

    const load = run('seed', {});

    expect(load.status).toBe(1);
    expect(load.output).toMatch(/not empty/i);
    expect(await db.counts()).toEqual(before);
  });

  it('with --if-empty, leaves a loaded database and succeeds', async () => {
    const before = await db.counts();

    const load = run('seed', {}, '--if-empty');

    expect(load.status).toBe(0);
    expect(load.output).toMatch(/not empty.*nothing was changed/i);
    expect(await db.counts()).toEqual(before);
  });

  it('with --if-empty, loads an empty database', async () => {
    await db.empty();

    expect(run('seed', {}, '--if-empty').status).toBe(0);
    expect(await db.counts()).toMatchObject({ store: 2 });
  });

  it('with --if-empty, still fails for any other problem', () => {
    const load = run(
      'seed',
      { DATABASE_URL: 'postgres://inventory:inventory@127.0.0.1:1/x' },
      '--if-empty',
    );

    expect(load.status).toBe(1);
  });

  it('refuses an argument it does not know, and changes nothing', async () => {
    await db.empty();

    expect(run('seed', {}, '--force').status).toBe(1);
    expect(await db.counts()).toMatchObject({ store: 0 });
  });

  it('names a missing setting and prints no stack', () => {
    const load = run('seed', { DATABASE_URL: '' });

    expect(load.status).toBe(1);
    expect(load.output).toContain('DATABASE_URL');
    expect(load.output).not.toMatch(/\n\s+at /);
  });

  it('prints neither the statement nor its values when the database fails', () => {
    const load = run('seed', { DATABASE_URL: 'postgres://inventory:inventory@127.0.0.1:1/x' });

    expect(load.status).toBe(1);
    expect(load.output).toContain('ECONNREFUSED');
    expect(load.output).not.toMatch(/select|insert|scrypt/i);
  });
});
