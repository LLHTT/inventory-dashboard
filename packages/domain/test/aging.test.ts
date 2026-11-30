import { describe, expect, it } from 'vitest';
import { ageVehicle, aggregate, deriveKpis } from '../src/inventory';
import { addDays, type VehicleStatus } from '../src/shared';
import { NOW, policy, TODAY, ZONE } from './fixtures';

const clock = { timeZone: ZONE, now: NOW };
const vehicle = (daysAgo: number | null, status: VehicleStatus | null = 'in_stock') => ({
  id: 'v',
  status,
  inStockSince: daysAgo === null ? null : addDays(TODAY, -daysAgo),
  listPrice: 100,
});

describe('aging', () => {
  it('AC-05: a lower configured threshold makes a 75-day vehicle aging and counted', () => {
    const at = (threshold: number) => {
      const aged = ageVehicle(vehicle(75), clock, threshold);
      return [aged.isAging, deriveKpis(aggregate([aged])).agingCount];
    };

    expect(at(policy.aging_threshold_days)).toEqual([false, 0]);
    expect(at(60)).toEqual([true, 1]);
  });

  it.each([
    [0, false],
    [90, false],
    [91, true],
  ])('BR-04, BR-06: day %i is aging: %s', (days, isAging) => {
    expect(ageVehicle(vehicle(days), clock, 90)).toMatchObject({ daysInStock: days, isAging });
  });

  it('BR-08: the aging start date is the entry date plus the threshold plus one', () => {
    expect(ageVehicle(vehicle(0), clock, 90).agingStartDate).toBe(addDays(TODAY, 91));
  });

  it.each(['in_transit', 'sold', null] as const)('BR-06: status %s never ages', (status) => {
    expect(ageVehicle(vehicle(200, status), clock, 90)).toMatchObject({
      daysInStock: 200,
      isAging: false,
    });
  });

  it('BR-06: a vehicle without an entry date has no days and does not age', () => {
    expect(ageVehicle(vehicle(null), clock, 90)).toMatchObject({
      daysInStock: null,
      isAging: false,
      agingStartDate: null,
    });
  });
});
