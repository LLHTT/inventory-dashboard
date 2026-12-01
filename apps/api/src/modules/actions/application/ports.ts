import type { StoreScope } from '../../../shared/storeScope';

export interface StoredEvent {
  id: string;
  vehicleId: string;
  actionCode: string;
  createdAt: string;
}

/** The action log of one store. Read here, and appended to; never changed. */
export interface ActionReads {
  /** The events of these vehicles, in one query. */
  forVehicles(vehicleIds: readonly string[]): Promise<StoredEvent[]>;
}

export type ActionRepository = (scope: StoreScope) => ActionReads;
