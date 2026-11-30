import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, daysInStock, storeToday, toStoreDate } from '../src/shared';

describe('store dates', () => {
  it('AC-03: each store counts days from its own local date', () => {
    // 28 November in Auckland, still 27 November in Los Angeles.
    const instant = new Date('2026-11-27T18:00:00Z');
    expect(storeToday('Pacific/Auckland', instant)).toBe('2026-11-28');
    expect(storeToday('America/Los_Angeles', instant)).toBe('2026-11-27');

    expect(daysInStock('2026-11-01', 'Pacific/Auckland', instant)).toBe(27);
    expect(daysInStock('2026-11-01', 'America/Los_Angeles', instant)).toBe(26);
  });

  it('BR-05: converts a source timestamp to the date in the store zone', () => {
    expect(toStoreDate('2026-11-27T03:00:00Z', 'America/New_York')).toBe('2026-11-26');
    expect(toStoreDate('2026-11-27T23:30:00-05:00', 'Europe/London')).toBe('2026-11-28');
  });

  it('BR-05: keeps a date-only value as a store-local date', () => {
    expect(toStoreDate('2026-11-27', 'Pacific/Auckland')).toBe('2026-11-27');
    expect(toStoreDate('2026-11-27', 'America/Los_Angeles')).toBe('2026-11-27');
  });

  it('BR-04: counts calendar days across a daylight saving change', () => {
    // Clocks move forward on 8 March 2026 in Los Angeles.
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
    expect(toStoreDate('2026-03-08T07:30:00Z', 'America/Los_Angeles')).toBe('2026-03-07');
    expect(toStoreDate('2026-03-09T07:30:00Z', 'America/Los_Angeles')).toBe('2026-03-09');
  });

  it('BR-08: adds days across months and years', () => {
    expect(addDays('2026-11-27', 91)).toBe('2027-02-26');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});
