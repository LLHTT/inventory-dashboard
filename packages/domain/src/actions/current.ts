import { toStoreDate } from '../shared';

export interface TimedEvent {
  id: string;
  createdAt: string;
}

/** Newest first; events with the same time are ordered by ID. */
export function sortHistory<T extends TimedEvent>(events: readonly T[]): T[] {
  return [...events].sort(
    (a, b) =>
      Date.parse(b.createdAt) - Date.parse(a.createdAt) ||
      (a.id < b.id ? 1 : a.id > b.id ? -1 : 0),
  );
}

/** AR-05: dated, in store time, before the current entry date. */
export const isPreviousStay = (event: TimedEvent, inStockSince: string | null, timeZone: string) =>
  inStockSince !== null && toStoreDate(event.createdAt, timeZone) < inStockSince;

/** AR-04: the latest event of the current stay. */
export function currentAction<T extends TimedEvent>(
  events: readonly T[],
  inStockSince: string | null,
  timeZone: string,
): T | null {
  if (inStockSince === null) return null;
  const latest = sortHistory(events).find(
    (event) => !isPreviousStay(event, inStockSince, timeZone),
  );
  return latest ?? null;
}
