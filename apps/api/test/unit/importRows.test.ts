// The inventory module's side of a load. The rules themselves are tested in the domain.
import { describe, expect, it } from 'vitest';
import { importRows, takeBaseline } from '../../src/modules/inventory';
import { loadPolicy } from '../../src/shared/config/policy';

const policy = loadPolicy();
const store = { id: 'store-1', code: 'north', timezone: 'America/New_York' };
const row = (stock: string, since: string, price: string, status = 'available') =>
  `north,${stock},SYNTH00000000${stock},Ford,Escape,2023,used,${status},${since},${price}`;
// The store date is 2026-11-27 in New York.
const now = new Date('2026-11-28T03:00:00Z');

describe('importing the rows of one store', () => {
  it('reads dates against the store date of the load', () => {
    const { vehicles } = importRows({
      store,
      rows: [row('0001', '2026-11-27', '100'), row('0002', '2026-11-28', '100')],
      now,
      policy,
    });

    expect(vehicles.map((vehicle) => vehicle.inStockSince)).toEqual(['2026-11-27', null]);
  });

  it('gives every row its own ID, as a vehicle or an exception', () => {
    const { vehicles, exceptions } = importRows({
      store,
      rows: [row('0001', '2026-11-01', '100'), 'broken', 'broken'],
      now,
      policy,
    });
    const ids = [...vehicles, ...exceptions].map((record) => record.id);

    expect(vehicles).toHaveLength(1);
    expect(exceptions).toHaveLength(2);
    expect(new Set(ids).size).toBe(3);
  });

  it('gives IDs that rise with the row, so that ties keep the received order', () => {
    const lines = Array.from({ length: 300 }, (_, i) =>
      i % 7 === 0 ? 'broken' : row(String(i).padStart(4, '0'), '2026-11-01', '100'),
    );
    const input = { store, rows: lines, now, policy };

    const { vehicles, exceptions } = importRows(input);

    for (const records of [vehicles, exceptions]) {
      const ids = records.map((record) => record.id);
      expect(ids).toEqual([...ids].sort());
      for (const id of ids) expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab]/);
    }
    expect(importRows(input).vehicles[0]?.id).not.toBe(vehicles[0]?.id);
  });

  it('takes the baseline from the aging vehicles, with the configured threshold', () => {
    const { vehicles } = importRows({
      store,
      rows: [
        row('0001', '2026-08-28', '100.10'), // 91 days: aging
        row('0002', '2026-08-01', '200.20'), // aging
        row('0003', '2026-08-01', ''), // aging, no price
        row('0004', '2026-08-29', '400'), // 90 days
        row('0005', '2026-08-01', '800', 'in transit'),
      ],
      now,
      policy,
    });

    expect(takeBaseline({ vehicles, store, now, policy })).toEqual({
      threshold: policy.aging_threshold_days,
      agingCount: 3,
      agingValue: 300.3,
    });
    expect(
      takeBaseline({ vehicles, store, now, policy: { ...policy, aging_threshold_days: 100 } }),
    ).toMatchObject({ threshold: 100, agingCount: 2, agingValue: 200.2 });
  });
});
