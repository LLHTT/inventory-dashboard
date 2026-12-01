import {
  errorEnvelopeSchema,
  facetsSchema,
  inventoryPageSchema,
} from '@inventory/contracts';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { loadPolicy } from '../../src/shared/config/policy';
import { A, B, startApi, type ApiOptions, type Manager, type TestApi } from './support/api';
import { openTestDatabase, type TestDatabase } from './support/database';
import { daysAgo, loadFixture, TODAY, type Fixture } from './support/fixtures';
import { LOADED_AT } from './support/seed';

let db: TestDatabase;
let api: TestApi | undefined;
beforeAll(async () => {
  db = await openTestDatabase();
});
afterEach(async () => {
  await api?.close();
  api = undefined;
});
afterAll(() => db.close());

const clock = { now: () => LOADED_AT };

/** Loads the fixture and returns a signed-in way to ask for the dashboard. */
async function dashboard(fixture: Fixture, options: ApiOptions = {}, manager: Manager = A) {
  await loadFixture(db, fixture);
  api = await startApi(db, undefined, { clock, ...options });
  const session = await api.signIn(manager);
  const get = (url: string) => api!.app.inject({ url, cookies: { sid: session.cookie } });
  return {
    session,
    get,
    async page(query = '') {
      const response = await get(`/api/inventory${query}`);
      expect(response.statusCode).toBe(200);
      return inventoryPageSchema.parse(response.json());
    },
  };
}

const stocks = (page: { items: { stockNumber: string | null }[] }) =>
  page.items.map((item) => item.stockNumber);
const byStock = <T extends { stockNumber: string | null }>(items: T[], stock: string) =>
  items.find((item) => item.stockNumber === stock);

describe('the inventory list', () => {
  it('AC-01: shows the 91-day vehicle as aging and first', async () => {
    const view = await dashboard({
      north: [
        { stock: 'NEW', since: 10 },
        { stock: 'OLD', since: 91 },
      ],
    });

    const page = await view.page();

    expect(stocks(page)).toEqual(['OLD', 'NEW']);
    expect(page.items[0]).toMatchObject({ isAging: true, daysInStock: 91 });
    expect(page.items[1]).toMatchObject({ isAging: false });
  });

  it('AC-02: counts the entry date as day 0 and starts aging 91 days later', async () => {
    const view = await dashboard({ north: [{ stock: 'TODAY', since: TODAY }] });

    expect((await view.page()).items[0]).toMatchObject({
      inStockSince: TODAY,
      daysInStock: 0,
      agingStartDate: daysAgo(-91),
    });
  });

  it('AC-04: does not age a vehicle at 90 days', async () => {
    const view = await dashboard({ north: [{ stock: 'EDGE', since: 90 }] });

    const page = await view.page();

    expect(page.items[0]).toMatchObject({ daysInStock: 90, isAging: false });
    expect(page.kpis.agingCount).toBe(0);
  });

  it('AC-06: maps each source status, keeps it, and lists only unsold vehicles', async () => {
    const statuses = [
      'available',
      'in reconditioning',
      'on hold',
      'in transit',
      'sold pending delivery',
      'sold',
      'wholesaled',
    ];
    const view = await dashboard({
      north: statuses.map((status) => ({ stock: status, status, since: 100 })),
    });

    const page = await view.page();

    expect(Object.fromEntries(page.items.map((i) => [i.stockNumber, i.isAging]))).toEqual({
      available: true,
      'in reconditioning': true,
      'on hold': true,
      'in transit': false,
    });
    const { rows } = await db.pool.query(
      'select stock_number, source_status from vehicle order by stock_number',
    );
    expect(rows.map((row) => row.source_status)).toEqual([...statuses].sort());
    expect(rows.every((row) => row.source_status === row.stock_number)).toBe(true);
  });

  it('AC-16: leaves a vehicle without a date out of the aging count, and lists it as a problem', async () => {
    const view = await dashboard({
      north: [
        { stock: 'NODATE', since: '' },
        { stock: 'OLD', since: 100 },
      ],
    });

    const page = await view.page();
    const quality = (await view.get('/api/data-quality')).json();

    expect(page.kpis.agingCount).toBe(1);
    expect(stocks(page)).toEqual(['OLD', 'NODATE']);
    expect(page.items[1]).toMatchObject({ daysInStock: null, isAging: false });
    expect(quality.vehicles).toEqual([
      expect.objectContaining({ stockNumber: 'NODATE', dqCodes: ['MISSING_IN_STOCK_SINCE'] }),
    ]);
  });

  it('AC-18: shows only matching rows, and figures of those rows', async () => {
    const view = await dashboard({
      north: [
        { stock: 'MATCH-OLD', make: 'Honda', model: 'Accord', since: 100, price: '100' },
        { stock: 'MATCH-NEW', make: 'Honda', model: 'Accord', since: 20, price: '200' },
        { stock: 'TOO-OLD', make: 'Honda', model: 'Accord', since: 200 },
        { stock: 'MODEL', make: 'Honda', model: 'Civic', since: 100 },
        { stock: 'MAKE', make: 'Ford', model: 'Accord', since: 100 },
        { stock: 'NODATE', make: 'Honda', model: 'Accord', since: '' },
      ],
    });

    const page = await view.page('?make=Honda&model=Accord&minDays=20&maxDays=120');

    expect(stocks(page)).toEqual(['MATCH-OLD', 'MATCH-NEW']);
    expect(page.total).toBe(2);
    expect(page.kpis).toEqual({
      agingCount: 1,
      agingValue: 100,
      agingWithoutPriceCount: 0,
      averageDaysInStock: 60,
      agingPercent: 50,
      noDateCount: 0,
    });
  });

  it('AC-19: computes each figure as defined', async () => {
    const view = await dashboard({
      north: [
        { stock: 'A', since: 100, price: '20000' },
        { stock: 'B', since: 120, price: '' },
        { stock: 'C', since: 20, price: '10000' },
        { stock: 'D', since: '' },
        { stock: 'E', since: 200, price: '5000', status: 'in transit' },
      ],
    });

    expect((await view.page()).kpis).toEqual({
      agingCount: 2,
      agingValue: 20000,
      agingWithoutPriceCount: 1,
      averageDaysInStock: 80,
      agingPercent: 50,
      noDateCount: 1,
    });
  });

  it('AC-20: shows zero counts and no percentage or average when nothing matches', async () => {
    const view = await dashboard({ north: [{ stock: 'A', since: 100 }] });

    expect(await view.page('?make=Nothing')).toMatchObject({
      items: [],
      total: 0,
      kpis: {
        agingCount: 0,
        agingValue: 0,
        agingWithoutPriceCount: 0,
        averageDaysInStock: null,
        agingPercent: null,
        noDateCount: 0,
      },
    });
  });

  it('pages one stable order of 50, with figures of the whole set', async () => {
    // Pairs of equal days, so that ties are ordered too.
    const north = Array.from({ length: 120 }, (_, i) => ({
      stock: `S-${String(i).padStart(3, '0')}`,
      since: 200 - Math.floor(i / 2),
    }));
    const view = await dashboard({ north });

    const pages = [await view.page(), await view.page('?page=2'), await view.page('?page=3')];

    expect(pages.flatMap(stocks)).toEqual(north.map((line) => line.stock));
    expect(pages.map((page) => page.items.length)).toEqual([50, 50, 20]);
    expect(pages[1]?.kpis).toEqual(pages[0]?.kpis);
    expect(await view.page('?page=9')).toMatchObject({ items: [], total: 120, page: 9 });
  });

  it('AC-10: answers the completion time of the load as the last sync, marked synthetic', async () => {
    const view = await dashboard({ north: [{ stock: 'A' }] });

    expect(await view.page()).toMatchObject({
      lastSyncedAt: LOADED_AT.toISOString(),
      synthetic: true,
      pageSize: 50,
    });
  });

  it('uses the store date, not the date of the server clock', async () => {
    // 04:30 UTC on the next day is still the load date in both stores.
    const late = new Date(`${daysAgo(-1)}T04:30:00Z`);
    const view = await dashboard(
      { north: [{ stock: 'A', since: TODAY }] },
      { clock: { now: () => late } },
    );

    expect((await view.page()).items[0]?.daysInStock).toBe(0);
  });

  it.each([
    'minDays=-1',
    'maxDays=1.5',
    'minDays=',
    'minDays=10&maxDays=9',
    'page=0',
    'make=',
    'make=Ford&make=Kia',
    'sort=price',
    'storeId=10000000-0000-4000-8000-000000000002',
  ])('refuses the query %s and records no view', async (query) => {
    const view = await dashboard({ north: [{ stock: 'A' }] });

    const response = await view.get(`/api/inventory?${query}`);

    expect(response.statusCode).toBe(422);
    expect(errorEnvelopeSchema.parse(response.json()).error.code).toBe('VALIDATION');
    const { rows } = await db.pool.query(
      "select * from activity_event where type = 'dashboard_view'",
    );
    expect(rows).toEqual([]);
  });

  it('offers the makes and models of the listed vehicles', async () => {
    const view = await dashboard({
      north: [
        { stock: 'A', make: 'Kia', model: 'Rio' },
        { stock: 'B', make: 'Ford', model: 'Escape', status: 'in transit' },
        { stock: 'C', make: 'Kia', model: 'Sorento' },
        { stock: 'D', make: 'Sold', model: 'Gone', status: 'sold' },
        { stock: 'E', make: '', model: '' },
      ],
      harbor: [{ stock: 'H', make: 'Mazda', model: 'CX-5' }],
    });

    const response = await view.get('/api/inventory/facets');

    expect(facetsSchema.parse(response.json())).toEqual({
      makes: ['Ford', 'Kia'],
      models: ['Escape', 'Rio', 'Sorento'],
    });
  });

  it('AC-17: shows nothing of a VIN that the other store holds too', async () => {
    const vin = 'FIXTURESHARED0001';
    const fixture = {
      north: [{ stock: 'N', vin }],
      harbor: [{ stock: 'H', vin }],
    };

    for (const [manager, own] of [
      [A, 'N'],
      [B, 'H'],
    ] as const) {
      const view = await dashboard(fixture, {}, manager);
      const page = await view.page();
      const quality = await view.get('/api/data-quality');

      expect(stocks(page)).toEqual([own]);
      expect(page.items[0]).toMatchObject({ vinFlag: 'valid', dqCodes: [] });
      expect(quality.json()).toEqual({ vehicles: [], importExceptions: [] });
      await api?.close();
      api = undefined;
    }
  });
});

describe('the current action on the list', () => {
  const event = (
    stockNumber: string,
    actionCode: string,
    daysBefore: number,
    stayBegan: number,
  ) => ({
    storeCode: 'north',
    loginIdentifier: A,
    stockNumber,
    actionCode,
    note: null,
    createdAt: `${daysAgo(daysBefore)}T15:00:00.000Z`,
    inStockSinceAtEvent: daysAgo(stayBegan),
    daysInStockAtEvent: stayBegan - daysBefore,
    thresholdAtEvent: 90,
  });

  it('AC-35: shows the latest action of the current stay, also of a retired code', async () => {
    const policy = loadPolicy();
    const retired = {
      ...policy,
      actions: policy.actions.map((action) => ({
        ...action,
        active: action.code !== 'WHOLESALE_CANDIDATE',
      })),
    };
    const view = await dashboard(
      {
        north: [
          { stock: 'TWO', since: 120 },
          { stock: 'PREVIOUS', since: 100 },
          { stock: 'NONE', since: 110 },
          { stock: 'FRESH', since: 30 },
          { stock: 'RETIRED', since: 130 },
        ],
        events: [
          event('TWO', 'UNDER_REVIEW', 20, 120),
          event('TWO', 'PRICE_REDUCTION_PLANNED', 5, 120),
          event('PREVIOUS', 'UNDER_REVIEW', 200, 320),
          event('FRESH', 'PROMOTION_MARKETING_PUSH', 10, 30),
          event('RETIRED', 'WHOLESALE_CANDIDATE', 3, 130),
        ],
      },
      { policy: retired },
    );

    const { items } = await view.page();
    const current = (stock: string) => byStock(items, stock)?.currentAction;

    expect(current('TWO')).toEqual({
      code: 'PRICE_REDUCTION_PLANNED',
      label: 'Price Reduction Planned',
    });
    expect(current('PREVIOUS')).toBeNull();
    expect(current('NONE')).toBeNull();
    expect(current('FRESH')?.label).toBe('Promotion/Marketing Push');
    expect(current('RETIRED')?.label).toBe('Wholesale Candidate');
  });
});

describe('activity', () => {
  it('AC-32: records the login and the dashboard view with user, store and time', async () => {
    const view = await dashboard({ north: [{ stock: 'A' }] });

    await view.page();

    const { rows } = await db.pool.query(
      'select type, user_id, store_id, created_at from activity_event order by type desc',
    );
    const who = { user_id: view.session.user.id, store_id: view.session.store.id };
    expect(rows).toEqual([
      { type: 'login', ...who, created_at: LOADED_AT },
      { type: 'dashboard_view', ...who, created_at: LOADED_AT },
    ]);
  });
});
