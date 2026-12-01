import type { StoreScope } from '../../../shared/storeScope';

export interface StoredEvent {
  id: string;
  vehicleId: string;
  userId: string;
  actionCode: string;
  note: string | null;
  createdAt: string;
}

/** What a new event holds. The snapshot figures are those of write time (MR-03). */
export interface NewEvent extends StoredEvent {
  inStockSinceAtEvent: string;
  daysInStockAtEvent: number;
  thresholdAtEvent: number;
  idempotencyKey: string | null;
}

/** The action log of one store. Read here, and appended to; never changed. */
export interface ActionLog {
  /** The events of these vehicles, in one query. */
  forVehicles(vehicleIds: readonly string[]): Promise<StoredEvent[]>;
  findByKey(userId: string, idempotencyKey: string): Promise<StoredEvent | null>;
  /** False, with nothing written, if the user already used the key. */
  append(event: NewEvent): Promise<boolean>;
}

export type ActionRepository = (scope: StoreScope) => ActionLog;

/** The names of users of one store, which the `auth` module owns. */
export type UserNames = (
  scope: StoreScope,
  userIds: readonly string[],
) => Promise<ReadonlyMap<string, string>>;
