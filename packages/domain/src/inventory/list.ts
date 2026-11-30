import type { VehicleStatus } from '../shared';
import type { Aging } from './aging';

export interface ListFilters {
  make?: string;
  model?: string;
  minDays?: number;
  maxDays?: number;
}

/** BR-28. */
export const listedVehicles = <T extends { status: VehicleStatus | null }>(vehicles: readonly T[]) =>
  vehicles.filter((vehicle) => vehicle.status === 'in_stock' || vehicle.status === 'in_transit');

/** BR-31: filters combine with AND. A days filter excludes records without days. */
export function filterVehicles<
  T extends Pick<Aging, 'daysInStock'> & { make: string | null; model: string | null },
>(vehicles: readonly T[], { make, model, minDays, maxDays }: ListFilters): T[] {
  const byDays = minDays !== undefined || maxDays !== undefined;
  return vehicles.filter(
    (vehicle) =>
      (make === undefined || vehicle.make === make) &&
      (model === undefined || vehicle.model === model) &&
      (!byDays ||
        (vehicle.daysInStock !== null &&
          vehicle.daysInStock >= (minDays ?? -Infinity) &&
          vehicle.daysInStock <= (maxDays ?? Infinity))),
  );
}

/** BR-29: aging first, then most days; records without days last. Ties by ID. */
export function orderVehicles<
  T extends Pick<Aging, 'daysInStock' | 'isAging'> & { id: string },
>(vehicles: readonly T[]): T[] {
  const days = (vehicle: T) => vehicle.daysInStock ?? -Infinity;
  return [...vehicles].sort(
    (a, b) =>
      Number(b.isAging) - Number(a.isAging) ||
      (days(a) === days(b) ? 0 : days(b) - days(a)) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}
