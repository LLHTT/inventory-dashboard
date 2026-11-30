import { describe, expect, it } from 'vitest';
import { filterVehicles, listedVehicles, orderVehicles } from '../src/inventory';
import type { VehicleStatus } from '../src/shared';

const item = (
  id: string,
  daysInStock: number | null,
  changes: { make?: string; model?: string; isAging?: boolean; status?: VehicleStatus | null } = {},
) => ({
  id,
  daysInStock,
  isAging: (daysInStock ?? 0) > 90,
  make: 'Ford',
  model: 'Focus',
  status: 'in_stock' as VehicleStatus | null,
  ...changes,
});

const ids = (items: { id: string }[]) => items.map((entry) => entry.id);

describe('inventory list', () => {
  it('BR-28: lists in-stock and in-transit vehicles only', () => {
    const all = (['in_stock', 'in_transit', 'sold', null] as const).map((status) =>
      item(String(status), 1, { status }),
    );

    expect(ids(listedVehicles(all))).toEqual(['in_stock', 'in_transit']);
  });

  it('BR-29: orders aging first, then most days, no days last, ties by ID', () => {
    const items = [
      item('none', null),
      item('b-tie', 10),
      item('transit', 300, { status: 'in_transit', isAging: false }),
      item('aging', 91),
      item('a-tie', 10),
      item('old', 120),
    ];

    expect(ids(orderVehicles(items))).toEqual(['old', 'aging', 'transit', 'a-tie', 'b-tie', 'none']);
    expect(ids(items)[0]).toBe('none');
  });

  const stock = [
    item('1', 10),
    item('2', 100, { model: 'Fiesta' }),
    item('3', 100, { make: 'Kia', model: 'Rio' }),
    item('4', 200),
    item('5', null),
  ];

  it.each([
    [{}, ['1', '2', '3', '4', '5']],
    [{ make: 'Ford' }, ['1', '2', '4', '5']],
    [{ model: 'Focus' }, ['1', '4', '5']],
    [{ minDays: 100 }, ['2', '3', '4']],
    [{ maxDays: 100 }, ['1', '2', '3']],
    [{ minDays: 0 }, ['1', '2', '3', '4']],
    [{ make: 'Ford', model: 'Focus', minDays: 11, maxDays: 200 }, ['4']],
    [{ make: 'ford' }, []],
  ])('BR-31: filters %o', (filters, expected) => {
    expect(ids(filterVehicles(stock, filters))).toEqual(expected);
  });
});
