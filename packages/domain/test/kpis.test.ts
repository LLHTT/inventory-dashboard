import { describe, expect, it } from 'vitest';
import { aggregate, deriveKpis } from '../src/inventory';
import type { VehicleStatus } from '../src/shared';

const item = (
  daysInStock: number | null,
  listPrice: number | null,
  status: VehicleStatus = 'in_stock',
) => ({
  daysInStock,
  listPrice,
  status,
  isAging: status === 'in_stock' && (daysInStock ?? 0) > 90,
});

const kpis = (items: ReturnType<typeof item>[]) => deriveKpis(aggregate(items));

describe('KPIs', () => {
  // The data of acceptance test 19.
  it('BR-33 to BR-36, BR-38: summarise the vehicles given', () => {
    expect(
      kpis([
        item(100, 20000),
        item(120, null),
        item(20, 10000),
        item(null, null),
        item(200, 5000, 'in_transit'),
      ]),
    ).toEqual({
      agingCount: 2,
      agingValue: 20000,
      agingWithoutPriceCount: 1,
      averageDaysInStock: 80,
      agingPercent: 50,
      noDateCount: 1,
    });
  });

  it('BR-36: shows counts of zero and no average or percentage for an empty set', () => {
    expect(kpis([])).toEqual({
      agingCount: 0,
      agingValue: 0,
      agingWithoutPriceCount: 0,
      averageDaysInStock: null,
      agingPercent: null,
      noDateCount: 0,
    });
  });

  it('BR-36: has no value when only vehicles in transit are given', () => {
    expect(kpis([item(10, 1, 'in_transit')])).toMatchObject({
      averageDaysInStock: null,
      agingPercent: null,
    });
  });

  it('BR-35: has no average when no in-stock vehicle has a date', () => {
    expect(kpis([item(null, 1)])).toMatchObject({ averageDaysInStock: null, agingPercent: 0 });
  });

  it('BR-34: counts every aging vehicle without a price', () => {
    expect(kpis([item(91, null), item(92, null)])).toMatchObject({
      agingValue: 0,
      agingWithoutPriceCount: 2,
    });
  });

  it('BR-34: sums prices exactly', () => {
    expect(kpis([item(91, 0.1), item(91, 0.2)]).agingValue).toBe(0.3);
  });
});
