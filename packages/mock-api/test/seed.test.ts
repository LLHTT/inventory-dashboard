import { describe, expect, it } from 'vitest';
import { storeToday, daysBetween } from '@inventory/domain';
import { loadPolicy } from '../src/config';
import { SEED_NOW } from '../src/clock';
import { seed } from '../src/seed';
import { loadSeed } from '../src/seed/load';

const policy = loadPolicy();
const loaded = loadSeed(seed, policy);
const [a, b] = seed.stores;
if (!a || !b) throw new Error('The seed has two stores.');

const inStore = (storeId: string) => loaded.vehicles.filter((v) => v.storeId === storeId);
const days = (since: string | null) =>
  since === null ? null : daysBetween(since, storeToday(a.timezone, new Date(SEED_NOW)));
const aging = loaded.vehicles.filter(
  (v) => v.status === 'in_stock' && (days(v.inStockSince) ?? 0) > 90,
);
const byId = new Map(loaded.vehicles.map((v) => [v.id, v]));

describe('synthetic seed data (FR-021)', () => {
  it('has two stores in different time zones, each with one manager and one load', () => {
    expect(seed.synthetic).toBe(true);
    expect(a.timezone).not.toBe(b.timezone);
    for (const store of [a, b]) {
      expect(seed.users.filter((user) => user.storeId === store.id)).toHaveLength(1);
      expect(loaded.syncRuns.filter((run) => run.storeId === store.id)).toHaveLength(1);
    }
  });

  it('stores every row, and the load counts reconcile (BR-24)', () => {
    for (const run of loaded.syncRuns) {
      expect(run.rowsReceived).toBe(seed.rows[run.storeId]?.length);
      expect(run.rowsReceived).toBe(run.rowsStored + run.rowsExcepted);
      expect(run.rowsStored).toBe(inStore(run.storeId).length);
    }
    expect(Object.values(seed.rows).flat().length).toBeLessThan(200);
  });

  it('has every source status and an unrecognised one', () => {
    const statuses = new Set(loaded.vehicles.map((v) => v.sourceStatus));

    for (const status of Object.keys(policy.source_status_mapping)) {
      expect(statuses).toContain(status);
    }
    expect(loaded.vehicles.some((v) => v.status === null && v.sourceStatus !== null)).toBe(true);
  });

  it('has vehicles at days 0, 90 and 91', () => {
    const ages = new Set(loaded.vehicles.map((v) => days(v.inStockSince)));

    expect([0, 90, 91].filter((age) => !ages.has(age))).toEqual([]);
  });

  it('has a row for every exception code and both import exception reasons', () => {
    const codes = new Set(loaded.vehicles.flatMap((v) => v.dqCodes));

    expect([...codes].sort()).toEqual(
      [
        'DUPLICATE_VIN',
        'INVALID_IN_STOCK_SINCE',
        'INVALID_MODEL_YEAR',
        'INVALID_VIN',
        'MISSING_IN_STOCK_SINCE',
        'MISSING_MAKE_MODEL',
        'MISSING_PRICE',
        'MISSING_VIN',
        'UNKNOWN_INVENTORY_TYPE',
        'UNKNOWN_STATUS',
      ].sort(),
    );
    expect(new Set(loaded.exceptions.map((entry) => entry.reason)).size).toBe(2);
  });

  it('has one VIN in both stores and a duplicate within a store', () => {
    const shared = loaded.vehicles.filter((v) => v.vin === 'SYNTHSHARED000001');

    expect(shared.map((v) => [v.storeId, v.vinFlag])).toEqual([
      [a.id, 'valid'],
      [b.id, 'valid'],
    ]);
    expect(inStore(a.id).filter((v) => v.vinFlag === 'duplicate').length).toBeGreaterThan(1);
  });

  it('has aging vehicles with and without prices', () => {
    expect(aging.some((v) => v.listPrice === null)).toBe(true);
    expect(aging.some((v) => v.listPrice !== null)).toBe(true);
  });

  it('has several makes and models, and more than one page in one store', () => {
    expect(new Set(inStore(a.id).map((v) => v.make)).size).toBeGreaterThan(3);
    expect(new Set(inStore(a.id).map((v) => v.model)).size).toBeGreaterThan(5);
    const listed = inStore(a.id).filter((v) => v.status === 'in_stock' || v.status === 'in_transit');
    expect(listed.length).toBeGreaterThan(50);
    expect(inStore(b.id).length).toBeLessThan(50);
  });

  it('has history with a previous stay and events on non-aging and sold vehicles', () => {
    const events = loaded.actions.map((event) => {
      const vehicle = byId.get(event.vehicleId);
      if (!vehicle) throw new Error(`Event ${event.id} has no vehicle.`);
      return { event, vehicle };
    });

    expect(
      events.some(
        ({ event, vehicle }) =>
          vehicle.inStockSince !== null && event.createdAt.slice(0, 10) < vehicle.inStockSince,
      ),
    ).toBe(true);
    expect(
      events.some(
        ({ vehicle }) => vehicle.status === 'in_stock' && (days(vehicle.inStockSince) ?? 0) <= 90,
      ),
    ).toBe(true);
    expect(events.some(({ vehicle }) => vehicle.status === 'sold')).toBe(true);
  });

  it('keeps each seeded event consistent with its store, user and snapshot (MR-03)', () => {
    for (const event of loaded.actions) {
      expect(byId.get(event.vehicleId)?.storeId).toBe(event.storeId);
      expect(seed.users.find((user) => user.id === event.userId)?.storeId).toBe(event.storeId);
      expect(Date.parse(event.createdAt)).toBeLessThan(Date.parse(SEED_NOW));
      const zone = seed.stores.find((store) => store.id === event.storeId)?.timezone ?? '';
      expect(event.daysInStockAtEvent).toBe(
        daysBetween(event.inStockSinceAtEvent, storeToday(zone, new Date(event.createdAt))),
      );
    }
    expect(new Set(loaded.actions.map((event) => event.id)).size).toBe(loaded.actions.length);
  });

  it('gives every record its own ID', () => {
    const ids = [...loaded.vehicles, ...loaded.exceptions, ...seed.stores, ...seed.users].map(
      (record) => record.id,
    );

    expect(new Set(ids).size).toBe(ids.length);
  });
});
