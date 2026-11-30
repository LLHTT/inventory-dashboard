import { configSchema, facetsSchema, inventoryPageSchema } from '@inventory/contracts';
import { describe, expect, it } from 'vitest';
import { loadPolicy } from '../src/config';
import { SEED_NOW } from '../src/clock';
import { A, errorCode, useMock } from './helpers';

describe('configuration and inventory routes (simulated by the mock)', () => {
  const mock = useMock();
  const page = async (query: Record<string, string> = {}) =>
    inventoryPageSchema.parse((await mock.call('inventory', { query })).body);
  const everyItem = async (query: Record<string, string> = {}) => {
    const first = await page(query);
    const rest = await Promise.all(
      Array.from({ length: Math.ceil(first.total / 50) - 1 }, (_, i) =>
        page({ ...query, page: String(i + 2) }),
      ),
    );
    return [first, ...rest].flatMap((entry) => entry.items);
  };

  it('returns the threshold, currency, locale and active actions only', async () => {
    await mock.signIn(A);
    const policy = loadPolicy();
    mock.setPolicy({
      ...policy,
      actions: policy.actions.map((action) => ({
        ...action,
        active: action.code !== 'NO_ACTION',
      })),
    });
    const config = configSchema.parse((await mock.call('config')).body);

    expect(config).toMatchObject({ agingThresholdDays: 90, currency: 'USD', locale: 'en-US' });
    expect(config.actions.map((action) => action.code)).toHaveLength(6);
    expect(config.actions.map((action) => action.code)).not.toContain('NO_ACTION');
  });

  it('BR-28, BR-29: pages the whole list in one stable order, aging first', async () => {
    await mock.signIn(A);
    const first = await page();
    const items = await everyItem();

    expect(first).toMatchObject({ page: 1, pageSize: 50 });
    expect(first.items).toHaveLength(50);
    expect(first.total).toBeGreaterThan(50);
    expect(items).toHaveLength(first.total);
    expect(new Set(items.map((item) => item.id)).size).toBe(first.total);
    expect(items.every((item) => item.status === 'in_stock' || item.status === 'in_transit')).toBe(
      true,
    );
    const rank = items.map((item) => [Number(item.isAging), item.daysInStock ?? -1]);
    const sorted = [...rank].sort(([a, b], [c, d]) => (c ?? 0) - (a ?? 0) || (d ?? 0) - (b ?? 0));
    expect(rank).toEqual(sorted);
    expect(await everyItem()).toEqual(items);
  });

  it('BR-32: computes the KPIs over the whole filtered set, not the page', async () => {
    await mock.signIn(A);
    const items = await everyItem();
    const [first, second] = [await page(), await page({ page: '2' })];

    expect(second.kpis).toEqual(first.kpis);
    expect(first.kpis.agingCount).toBe(items.filter((item) => item.isAging).length);
  });

  it.each([
    [{ make: 'Ford' }],
    [{ model: 'Accord' }],
    [{ minDays: '91' }],
    [{ maxDays: '30' }],
    [{ make: 'Honda', model: 'Accord', minDays: '10', maxDays: '120' }],
  ])('BR-31, BR-32: filters rows and KPIs by %o', async (query: Record<string, string>) => {
    await mock.signIn(A);
    const all = await everyItem();
    const result = await page(query);
    const expected = all.filter(
      (item) =>
        (query.make === undefined || item.make === query.make) &&
        (query.model === undefined || item.model === query.model) &&
        (query.minDays === undefined ||
          (item.daysInStock !== null && item.daysInStock >= Number(query.minDays))) &&
        (query.maxDays === undefined ||
          (item.daysInStock !== null && item.daysInStock <= Number(query.maxDays))),
    );

    expect(expected.length).toBeGreaterThan(0);
    expect(expected.length).toBeLessThan(all.length);
    expect(result.total).toBe(expected.length);
    expect(result.items).toEqual(expected.slice(0, 50));
    expect(result.kpis.agingCount).toBe(expected.filter((item) => item.isAging).length);
  });

  it('BR-36: shows zero counts and no average or percentage when nothing matches', async () => {
    await mock.signIn(A);

    expect(await page({ make: 'Nothing' })).toMatchObject({
      items: [],
      total: 0,
      kpis: { agingCount: 0, averageDaysInStock: null, agingPercent: null },
    });
  });

  it('returns no rows and the correct total past the last page', async () => {
    await mock.signIn(A);
    const first = await page();

    expect(await page({ page: '99' })).toMatchObject({ items: [], total: first.total, page: 99 });
  });

  it.each<[string, Record<string, string> | [string, string][]]>([
    ['a negative number', { minDays: '-1' }],
    ['a fraction', { maxDays: '1.5' }],
    ['an empty number', { minDays: '' }],
    ['a minimum above the maximum', { minDays: '10', maxDays: '9' }],
    ['page zero', { page: '0' }],
    ['an empty make', { make: '' }],
    ['a repeated make', [['make', 'Ford'], ['make', 'Kia']]],
    ['a sort', { sort: 'price' }],
    ['a store', { storeId: 'x' }],
  ])('rejects %s', async (_case, query) => {
    await mock.signIn(A);
    const response = await mock.call('inventory', { query });

    expect([response.status, errorCode(response.body)]).toEqual([422, 'VALIDATION']);
  });

  it('offers the makes and models of the listed vehicles', async () => {
    await mock.signIn(A);
    const items = await everyItem();
    const facets = facetsSchema.parse((await mock.call('facets')).body);
    const unique = (values: (string | null)[]) =>
      [...new Set(values.filter((value): value is string => value !== null))].sort();

    expect(facets).toEqual({
      makes: unique(items.map((item) => item.make)),
      models: unique(items.map((item) => item.model)),
    });
  });

  it('BR-17, BR-20: reports the last sync and marks the data as synthetic', async () => {
    await mock.signIn(A);

    expect(await page()).toMatchObject({
      lastSyncedAt: '2026-11-27T17:00:00.000Z',
      synthetic: true,
    });
  });

  it('AR-11: gives each row its current action or none', async () => {
    await mock.signIn(A);
    const items = await everyItem();
    const byStock = (stock: string) => items.find((item) => item.stockNumber === stock);

    expect(byStock('N-SHARED')?.currentAction).toEqual({
      code: 'PRICE_REDUCTION_PLANNED',
      label: 'Price Reduction Planned',
    });
    expect(byStock('N-PREVIOUS')?.currentAction).toBeNull();
    expect(byStock('N-DAY91')?.currentAction).toBeNull();
    expect(byStock('N-FRESH')?.currentAction?.code).toBe('PROMOTION_MARKETING_PUSH');
  });

  it('AR-11, AR-08: still labels a current action whose code is retired', async () => {
    await mock.signIn(A);
    const policy = loadPolicy();
    mock.setPolicy({
      ...policy,
      actions: policy.actions.map((action) => ({ ...action, active: false })),
    });
    const items = await everyItem();

    expect(items.find((item) => item.stockNumber === 'N-SHARED')?.currentAction?.label).toBe(
      'Price Reduction Planned',
    );
  });

  it('AC-32: (simulated) records login and dashboard view with user, store and time', async () => {
    const { user, store } = await mock.signIn(A);
    await mock.call('inventory');
    const events = Object.entries(mock.snapshot())
      .filter(([key]) => key.includes(':activity:'))
      .map(([, value]) => JSON.parse(String(value)) as Record<string, string>)
      .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));

    expect(events.map((event) => event.type)).toEqual(['login', 'dashboard_view']);
    for (const event of events) {
      expect(event).toMatchObject({ userId: user.id, storeId: store.id });
      expect(Date.parse(String(event.createdAt))).toBeGreaterThanOrEqual(Date.parse(SEED_NOW));
    }
  });
});
