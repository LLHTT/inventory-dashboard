import type { VehicleStatus } from '../shared';
import type { Aging } from './aging';

export interface KpiAggregates {
  agingCount: number;
  /** In cents, so that sums are exact. */
  agingValueCents: number;
  agingWithoutPriceCount: number;
  inStockCount: number;
  datedCount: number;
  datedDaysSum: number;
}

export interface Kpis {
  agingCount: number;
  agingValue: number;
  agingWithoutPriceCount: number;
  averageDaysInStock: number | null;
  /** 0 to 100. */
  agingPercent: number | null;
  noDateCount: number;
}

type Counted = Pick<Aging, 'daysInStock' | 'isAging'> & {
  status: VehicleStatus | null;
  listPrice: number | null;
};

/** The totals of the vehicles given; a database can supply the same figures. */
export function aggregate(vehicles: readonly Counted[]): KpiAggregates {
  const aging = vehicles.filter((vehicle) => vehicle.isAging);
  const inStock = vehicles.filter((vehicle) => vehicle.status === 'in_stock');
  const days = inStock.flatMap((vehicle) => vehicle.daysInStock ?? []);
  return {
    agingCount: aging.length,
    agingValueCents: aging.reduce((sum, v) => sum + Math.round((v.listPrice ?? 0) * 100), 0),
    agingWithoutPriceCount: aging.filter((vehicle) => vehicle.listPrice === null).length,
    inStockCount: inStock.length,
    datedCount: days.length,
    datedDaysSum: days.reduce((sum, value) => sum + value, 0),
  };
}

/** BR-33 to BR-36 and BR-38. No value is shown rather than a division by zero. */
export function deriveKpis(totals: KpiAggregates): Kpis {
  const { agingCount, inStockCount, datedCount } = totals;
  return {
    agingCount,
    agingValue: totals.agingValueCents / 100,
    agingWithoutPriceCount: totals.agingWithoutPriceCount,
    averageDaysInStock: datedCount ? totals.datedDaysSum / datedCount : null,
    agingPercent: inStockCount ? (agingCount * 100) / inStockCount : null,
    noDateCount: inStockCount - datedCount,
  };
}
