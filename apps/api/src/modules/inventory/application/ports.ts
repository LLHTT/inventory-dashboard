import type { CurrentAction, DataQuality } from '@inventory/contracts';
import type { Vehicle } from '@inventory/domain/inventory';
import type { RequestContext } from '../../../shared/requestContext';
import type { StoreScope } from '../../../shared/storeScope';

/** What the list shows of a stored vehicle. */
export type StoredVehicle = Omit<Vehicle, 'storeId' | 'rawRow' | 'sourceStatus'>;

/** The inventory of one store. */
export interface InventoryReads {
  /** BR-28: in stock and in transit. */
  listed(): Promise<StoredVehicle[]>;
  /** BR-25: every vehicle with a data-quality code, whatever its status. */
  withProblems(): Promise<DataQuality['vehicles']>;
  importExceptions(): Promise<DataQuality['importExceptions']>;
  /** One vehicle of the store, whatever its status; null for any other ID. */
  find(vehicleId: string): Promise<(StoredVehicle & { sourceStatus: string | null }) | null>;
  /** The completion of the latest load (BR-17). */
  lastSyncedAt(): Promise<Date | null>;
}

export type InventoryRepository = (scope: StoreScope) => InventoryReads;

/**
 * The one lookup across stores besides sign-in (constitution XI): which store holds an ID
 * that the own store does not. For the security log only; no caller sees it.
 */
export type VehicleOwnerProbe = (vehicleId: string) => Promise<string | null>;

/**
 * The current action of vehicles (AR-04, AR-11), which the `actions` module owns and
 * implements (ADR-0010). A vehicle without one is left out of the answer.
 */
export interface CurrentActions {
  of(
    context: RequestContext,
    vehicles: readonly { id: string; inStockSince: string | null }[],
  ): Promise<ReadonlyMap<string, NonNullable<CurrentAction>>>;
}
