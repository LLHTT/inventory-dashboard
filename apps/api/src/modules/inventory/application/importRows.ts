// What a load needs from the inventory rules. The rules live in the domain.
import { randomUUID } from 'node:crypto';
import {
  ageVehicle,
  aggregate,
  classifyRows,
  deriveKpis,
  type Vehicle,
} from '@inventory/domain/inventory';
import { storeToday, type Policy } from '@inventory/domain/shared';

interface Store {
  id: string;
  /** Named by each raw row of the store. */
  code: string;
  timezone: string;
}

interface ImportInput {
  store: Store;
  rows: readonly string[];
  /** The instant of the load. */
  now: Date;
  policy: Policy;
}

/** Every row as a vehicle or an import exception (BR-24). */
export const importRows = ({ store, rows, now, policy }: ImportInput) =>
  classifyRows({
    storeId: store.id,
    storeCode: store.code,
    timeZone: store.timezone,
    runDate: storeToday(store.timezone, now),
    rows,
    policy,
    idFor: () => randomUUID(),
  });

/** MR-02: the aging count and value of one store at the instant of the load. */
export function takeBaseline({
  vehicles,
  store,
  now,
  policy,
}: {
  vehicles: readonly Vehicle[];
  store: Pick<Store, 'timezone'>;
  now: Date;
  policy: Policy;
}) {
  const threshold = policy.aging_threshold_days;
  const clock = { timeZone: store.timezone, now };
  const aged = vehicles.map((vehicle) => ageVehicle(vehicle, clock, threshold));
  const { agingCount, agingValue } = deriveKpis(aggregate(aged));
  return { threshold, agingCount, agingValue };
}
