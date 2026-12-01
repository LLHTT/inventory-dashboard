import { DQ_CODES } from '@inventory/domain/inventory';
import { dataQualitySchema, inventoryPageSchema } from '@inventory/contracts';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { A, startApi, type TestApi } from './support/api';
import { openTestDatabase, type TestDatabase } from './support/database';
import { csv, daysAgo, loadFixture, type Fixture, type Line } from './support/fixtures';
import { LOADED_AT } from './support/seed';

let db: TestDatabase;
let api: TestApi;
beforeAll(async () => {
  db = await openTestDatabase();
});
afterEach(() => api.close());
afterAll(() => db.close());

async function dashboard(fixture: Fixture) {
  await loadFixture(db, fixture);
  api = await startApi(db, undefined, { clock: { now: () => LOADED_AT } });
  const { cookie } = await api.signIn(A);
  const get = async (url: string) =>
    (await api.app.inject({ url, cookies: { sid: cookie } })).json() as unknown;
  return {
    quality: async () => dataQualitySchema.parse(await get('/api/data-quality')),
    list: async () => inventoryPageSchema.parse(await get('/api/inventory')),
  };
}

describe('the data quality list', () => {
  it('AC-13: shows one record for each code, with VIN codes that match the flag', async () => {
    const cases: [string, Line][] = [
      ['MISSING_IN_STOCK_SINCE', { stock: '1', since: '' }],
      ['INVALID_IN_STOCK_SINCE', { stock: '2', since: daysAgo(-1) }],
      ['MISSING_VIN', { stock: '3', vin: '' }],
      ['INVALID_VIN', { stock: '4', vin: 'SHORT' }],
      ['DUPLICATE_VIN', { stock: '5', vin: 'FIXTUREDUPLICATE1' }],
      ['MISSING_PRICE', { stock: '6', price: '0' }],
      ['UNKNOWN_STATUS', { stock: '7', status: 'at auction' }],
      ['MISSING_MAKE_MODEL', { stock: '8', make: '' }],
      ['UNKNOWN_INVENTORY_TYPE', { stock: '9', type: 'rental' }],
      ['INVALID_MODEL_YEAR', { stock: '10', year: '23' }],
    ];
    expect(cases.map(([code]) => code)).toEqual([...DQ_CODES]);
    const view = await dashboard({
      north: [
        ...cases.map(([, line]) => line),
        { stock: '11', vin: 'FIXTUREDUPLICATE1' },
        { stock: 'CLEAN' },
      ],
    });

    const { vehicles } = await view.quality();

    // In the order the rows were received.
    expect(vehicles.map((vehicle) => [vehicle.stockNumber, vehicle.dqCodes])).toEqual([
      ...cases.map(([code, line]) => [line.stock, [code]]),
      ['11', ['DUPLICATE_VIN']],
    ]);
    const { rows } = await db.pool.query(
      `select stock_number, vin_flag from vehicle
        where vin_flag <> 'valid' order by stock_number`,
    );
    expect(rows).toEqual([
      { stock_number: '11', vin_flag: 'duplicate' },
      { stock_number: '3', vin_flag: 'missing' },
      { stock_number: '4', vin_flag: 'invalid' },
      { stock_number: '5', vin_flag: 'duplicate' },
    ]);
  });

  it('AC-14: stores 8 vehicles and lists 2 import exceptions of ten rows', async () => {
    const broken = 'north,cut short';
    const elsewhere = csv('elsewhere', { stock: '10' });
    const view = await dashboard({
      north: [
        ...['1', '2', '3', '4', '5', '6', '7'].map((stock) => ({ stock })),
        { stock: '8', status: 'sold' },
        broken,
        elsewhere,
      ],
    });

    const quality = await view.quality();

    const { rows: counts } = await db.pool.query(
      `select rows_received, rows_stored, rows_excepted,
              (select count(*)::int from vehicle v where v.store_id = r.store_id) as vehicles
         from sync_run r where rows_received = 10`,
    );
    expect(counts).toEqual([
      { rows_received: 10, rows_stored: 8, rows_excepted: 2, vehicles: 8 },
    ]);
    expect(quality.importExceptions.map(({ reason, rawRow }) => ({ reason, rawRow }))).toEqual(
      [
        { reason: 'UNPARSEABLE_ROW', rawRow: broken },
        { reason: 'STORE_MISMATCH', rawRow: elsewhere },
      ],
    );
    expect((await view.list()).synthetic).toBe(true);
  });

  it('lists a sold vehicle too, with its row as received', async () => {
    const sold = csv('north', { stock: 'SOLD', status: 'sold', price: '' });
    const view = await dashboard({ north: [sold] });

    expect((await view.quality()).vehicles).toEqual([
      expect.objectContaining({
        stockNumber: 'SOLD',
        status: 'sold',
        dqCodes: ['MISSING_PRICE'],
        rawRow: sold,
      }),
    ]);
  });
});
