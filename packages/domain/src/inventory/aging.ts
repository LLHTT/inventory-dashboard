import { addDays, daysInStock, type VehicleStatus } from '../shared';

export interface Aging {
  daysInStock: number | null;
  isAging: boolean;
  agingStartDate: string | null;
}

export interface StoreClock {
  timeZone: string;
  now: Date;
}

/** BR-04 to BR-09. The entry date is used as received, never inferred. */
export function ageVehicle<T extends { status: VehicleStatus | null; inStockSince: string | null }>(
  vehicle: T,
  { timeZone, now }: StoreClock,
  threshold: number,
): T & Aging {
  const since = vehicle.inStockSince;
  const days = since === null ? null : daysInStock(since, timeZone, now);
  return {
    ...vehicle,
    daysInStock: days,
    isAging: vehicle.status === 'in_stock' && days !== null && days > threshold,
    agingStartDate: since === null ? null : addDays(since, threshold + 1),
  };
}
