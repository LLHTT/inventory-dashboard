import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { scryptPasswordHasher } from '../../src/modules/auth';
import { seedFiles, type SeedStore } from '../../src/modules/seed';
import { loadPolicy } from '../../src/shared/config/policy';
import { describeError } from '../../src/shared/db/errors';
import { importException, vehicle as vehicleTable } from '../../src/shared/db/schema';
import { openTestDatabase, type TestDatabase } from './support/database';
import { actionRow, insert } from './support/records';
import { LOADED_AT, SEED_DIR, seedHarness } from './support/seed';

let db: TestDatabase;
let seed: ReturnType<typeof seedHarness>;
const copies: string[] = [];

beforeAll(async () => {
  db = await openTestDatabase();
  seed = seedHarness(db.url);
});
beforeEach(() => db.empty());
afterEach(() => {
  for (const copy of copies.splice(0)) rmSync(copy, { recursive: true, force: true });
});
afterAll(async () => {
  await seed.close();
  await db.close();
});

const rows = async <T>(query: string, values: unknown[] = []) =>
  (await db.pool.query(query, values)).rows as T[];

/** A copy of the seed directory with one file rewritten. */
function seedWith(file: string, change: (text: string) => string) {
  const copy = mkdtempSync(join(tmpdir(), 'seed-'));
  copies.push(copy);
  cpSync(SEED_DIR, copy, { recursive: true });
  writeFileSync(join(copy, file), change(readFileSync(join(copy, file), 'utf8')));
  return seedFiles(copy);
}

type Event = Record<string, unknown>;
const withEvent = (change: Event) =>
  seedWith('action-events.json', (text) => {
    const [first, ...rest] = JSON.parse(text) as Event[];
    return JSON.stringify([{ ...first, ...change }, ...rest]);
  });

const received = (code: string) =>
  readFileSync(join(SEED_DIR, `inventory/${code}.csv`), 'utf8')
    .replace(/\n$/, '')
    .split('\n')
    .slice(1);

const storeId = (code: string) =>
  (
    JSON.parse(readFileSync(join(SEED_DIR, 'stores.json'), 'utf8')) as {
      stores: { id: string; code: string }[];
    }
  ).stores.find((store) => store.code === code)?.id;

const expectEmpty = async () =>
  expect(Object.values(await db.counts()).every((count) => count === 0)).toBe(true);

/** The real store, failing at its last write. */
const failingAtTheEnd = (store: SeedStore): SeedStore => ({
  transaction: (work) =>
    store.transaction((writer) =>
      work({ ...writer, insertActions: () => Promise.reject(new Error('The disk is full.')) }),
    ),
});

describe('loading the seed', () => {
  it('AC-10: writes nothing when a load fails after most of its writes', async () => {
    const store = failingAtTheEnd(seed.dependencies().store);

    await expect(seed.load({ store })).rejects.toThrow('The disk is full.');

    await expectEmpty();
  });

  it('AC-10: writes nothing when the database refuses a record', async () => {
    const source = seedWith('stores.json', (text) => text.replace('manager.b', 'manager.a'));

    await expect(seed.load({ source })).rejects.toThrow();

    await expectEmpty();
  });

  it('AC-10: stores the completion time of a successful load as the last sync of each store', async () => {
    await seed.load();

    const runs = await rows<{ finished_at: Date }>('select finished_at from sync_run');
    expect(runs.map((run) => run.finished_at)).toEqual([LOADED_AT, LOADED_AT]);
  });

  it('stores every received row as a vehicle or an import exception, unchanged', async () => {
    const report = await seed.load();

    for (const { storeCode, rowsReceived, rowsStored, rowsExcepted } of report) {
      const lines = received(storeCode);
      const stored = await rows<{ raw_row: string }>(
        `select raw_row from vehicle where store_id = $1
         union all select raw_row from import_exception where store_id = $1`,
        [storeId(storeCode)],
      );

      expect(rowsReceived).toBe(lines.length);
      expect(rowsStored + rowsExcepted).toBe(lines.length);
      expect(stored.map((row) => row.raw_row).sort()).toEqual([...lines].sort());
    }
    expect(report.map((entry) => entry.storeCode)).toEqual(['north', 'harbor']);
    expect(await db.counts()).toMatchObject({
      store: 2,
      user: 2,
      sync_run: 2,
      baseline_snapshot: 2,
      import_exception: 2,
      action_event: 6,
      activity_event: 0,
      session: 0,
    });
  });

  it('keeps a missing value missing, and its code raised', async () => {
    await seed.load();

    const [vehicle] = await rows<Record<string, unknown>>(
      "select list_price, in_stock_since, dq_codes from vehicle where stock_number = 'N-NOPRICE'",
    );
    expect(vehicle).toMatchObject({ list_price: null, dq_codes: ['MISSING_PRICE'] });
  });

  it('stores passwords only as hashes that verify', async () => {
    await seed.load();

    const users = await rows<{ credential: string }>('select credential from "user"');
    for (const { credential } of users) {
      expect(credential).not.toContain('demo-password');
      await expect(scryptPasswordHasher.verify('demo-password', credential)).resolves.toBe(true);
    }
  });

  it('links each past event to the vehicle and user of its store', async () => {
    await seed.load();

    const events = await rows<Record<string, unknown>>(
      `select v.stock_number, u.login_identifier, e.action_code, e.note,
              e.days_in_stock_at_event, e.threshold_at_event
         from action_event e
         join vehicle v on v.id = e.vehicle_id
         join "user" u on u.id = e.user_id
        where v.stock_number = 'N-SHARED' order by e.created_at`,
    );
    expect(events).toEqual([
      expect.objectContaining({ login_identifier: 'manager.a', days_in_stock_at_event: 100 }),
      expect.objectContaining({
        action_code: 'PRICE_REDUCTION_PLANNED',
        note: 'Compare with similar listings first.',
        days_in_stock_at_event: 115,
        threshold_at_event: 90,
      }),
    ]);
  });

  it('AC-10: takes the sync time after the vehicles are written, not at the start', async () => {
    const completed = new Date(LOADED_AT.getTime() + 60_000);
    let written = false;
    const real = seed.dependencies().store;
    // The clock moves only once the vehicles are in.
    const store: SeedStore = {
      transaction: (work) =>
        real.transaction((writer) =>
          work({
            ...writer,
            insertVehicles: async (vehicles) => {
              await writer.insertVehicles(vehicles);
              written = true;
            },
          }),
        ),
    };

    await seed.load({ store, now: () => (written ? completed : LOADED_AT) });

    const runs = await rows<{ finished_at: Date }>('select finished_at from sync_run');
    expect(runs.map((run) => run.finished_at)).toEqual([completed, completed]);
    // The baseline carries the instant its figures were computed for.
    const taken = await rows<{ taken_at: Date }>('select taken_at from baseline_snapshot');
    expect(taken.map((row) => row.taken_at)).toEqual([LOADED_AT, LOADED_AT]);
  });

  it('gives each raw row back unchanged through the data layer', async () => {
    const odd = ['12345', 'true', 'null', '"quoted"', '{"a":1}'];
    const source = seedWith(
      'inventory/harbor.csv',
      (text) => `${text.split('\n')[0]}\n${[...odd, ...received('harbor')].join('\n')}\n`,
    );

    await seed.load({ source });

    const stored = await seed.connection.db.select().from(importException);
    expect(stored.map((record) => record.rawRow)).toEqual(expect.arrayContaining(odd));
    const [vehicle] = await seed.connection.db.select().from(vehicleTable).limit(1);
    expect(typeof vehicle?.rawRow).toBe('string');
  });

  it('names a seed file that is not readable JSON', async () => {
    const source = seedWith('stores.json', () => '{ "stores": [ , ] }');

    const failure = await seed.load({ source }).catch((error: unknown) => describeError(error));

    expect(failure).toMatch(/stores\.json/);
  });

  it.each([
    ['is not UTF-8', Buffer.from([0x43, 0xeb, 0x0a]), /north\.csv.*UTF-8/],
    ['holds a zero byte', Buffer.from('north,\0\n'), /north\.csv line 80.*zero byte/],
  ])('refuses an inventory file that %s, naming it', async (_, bytes, message) => {
    const source = seedWith('inventory/north.csv', (text) => text);
    appendFileSync(join(copies.at(-1) as string, 'inventory/north.csv'), bytes);

    await expect(seed.load({ source })).rejects.toThrow(message);

    await expectEmpty();
  });

  it('AC-11: refuses a database that is not empty and changes nothing', async () => {
    await seed.load();
    const before = await db.counts();

    await expect(seed.load()).rejects.toThrow(/not empty.*nothing was changed/i);

    expect(await db.counts()).toEqual(before);
  });

  it('AC-11: refuses when a single table holds a single row', async () => {
    await insert(db.pool, 'store', {
      id: '10000000-0000-4000-8000-000000000009',
      name: 'Left over',
      timezone: 'America/New_York',
    });

    await expect(seed.load()).rejects.toThrow(/not empty/i);

    expect(await db.counts()).toMatchObject({ store: 1, user: 0, vehicle: 0 });
  });

  it('AC-11: lets only one of two loads at the same time write', async () => {
    const results = await Promise.allSettled([seed.load(), seed.load()]);

    expect(results.map((result) => result.status).sort()).toEqual(['fulfilled', 'rejected']);
    expect(results.find((result) => result.status === 'rejected')).toMatchObject({
      reason: { message: expect.stringMatching(/not empty/i) },
    });
    expect(await db.counts()).toMatchObject({ store: 2, sync_run: 2 });
  });

  it('AC-33: keeps one baseline for each store with the values of load time', async () => {
    const { aging_threshold_days: threshold } = loadPolicy();
    await seed.load();
    const baselines = () =>
      rows('select * from baseline_snapshot order by store_id');
    const atLoad = await baselines();
    // Counted by the database, apart from the code that wrote the baseline.
    const expected = await rows(
      `select store_id, count(*)::int as aging_count, coalesce(sum(list_price), 0) as aging_value
         from vehicle
        where status = 'in_stock' and date '2026-11-27' - in_stock_since > $1
        group by store_id order by store_id`,
      [threshold],
    );
    expect(atLoad).toEqual(
      expected.map((row) => ({ ...(row as object), taken_at: LOADED_AT, threshold })),
    );

    // Time passes, an action is logged, and a load is tried with another threshold.
    const [event] = await rows<Record<string, string>>(
      'select store_id as store, user_id as "user", vehicle_id as vehicle from action_event',
    );
    await insert(
      db.pool,
      'action_event',
      actionRow(event as { store: string; user: string; vehicle: string }),
    );
    await expect(
      seed.load({
        now: () => new Date('2027-03-01T00:00:00Z'),
        policy: { ...loadPolicy(), aging_threshold_days: 10 },
      }),
    ).rejects.toThrow(/not empty/i);

    expect(await baselines()).toEqual(atLoad);
  });

  it('refuses seed files that are not marked synthetic', async () => {
    const source = seedWith('manifest.json', () => '{ "synthetic": false, "version": "1" }');

    await expect(seed.load({ source })).rejects.toThrow(/synthetic/);

    await expectEmpty();
  });

  it('refuses an inventory file with another header', async () => {
    const source = seedWith('inventory/north.csv', (text) => text.replace('vin', 'VIN'));

    await expect(seed.load({ source })).rejects.toThrow(/north\.csv.*header/);

    await expectEmpty();
  });

  it('refuses an inventory file that no store claims, rather than drop its rows', async () => {
    const source = seedWith('inventory/harbor.csv', (text) => text);
    const stray = copies.at(-1) as string;
    writeFileSync(join(stray, 'inventory/south.csv'), 'store_code\n');

    await expect(seed.load({ source })).rejects.toThrow(/south\.csv/);

    await expectEmpty();
  });

  it('stores a blank line as an import exception', async () => {
    const source = seedWith('inventory/harbor.csv', (text) => `${text}\n`);

    await seed.load({ source });

    expect(await db.counts()).toMatchObject({ import_exception: 3 });
  });

  it('reads Windows line ends as line ends', async () => {
    const source = seedWith('inventory/harbor.csv', (text) => text.replaceAll('\n', '\r\n'));

    await seed.load({ source });

    expect(await db.counts()).toMatchObject({ import_exception: 2, sync_run: 2 });
  });

  it.each([
    ['no vehicle', { stockNumber: 'N-NONE' }],
    ['two vehicles', { stockNumber: 'N-DUPLICATED' }],
    ['a user of another store', { loginIdentifier: 'manager.b' }],
    ['an unconfigured action', { actionCode: 'SCRAP' }],
    ['a future time', { createdAt: '2026-11-28T00:00:00.000Z' }],
  ])('refuses a past event that names %s', async (name, change) => {
    const source = withEvent(change);
    if (name === 'two vehicles') {
      const file = join(copies.at(-1) as string, 'inventory/north.csv');
      const text = readFileSync(file, 'utf8');
      const row = 'north,N-DUPLICATED,,Ford,Escape,2023,used,available,2026-08-01,100\n';
      writeFileSync(file, text + row + row);
    }

    await expect(seed.load({ source })).rejects.toThrow(/event 1/);

    await expectEmpty();
  });
});
