// One vehicle for the `actions` module, aged by the same rules as the list (ADR-0011).
import type { PolicyConfig, Vehicle as VehicleView } from '@inventory/contracts';
import { ageVehicle } from '@inventory/domain/inventory';
import type { RequestContext } from '../../../shared/requestContext';
import type { InventoryRepository, VehicleOwnerProbe } from './ports';
import { vehicleView } from './vehicleView';

export type FoundVehicle = Omit<VehicleView, 'currentAction'>;

export interface VehicleLookup {
  /** Null for an ID that the session's store does not hold. */
  find(
    context: RequestContext,
    vehicleId: string,
    now: Date,
  ): Promise<{ vehicle: FoundVehicle; sourceStatus: string | null } | null>;
  ownerForAudit: VehicleOwnerProbe;
}

export function createVehicleLookup(
  repository: InventoryRepository,
  ownerForAudit: VehicleOwnerProbe,
  policy: PolicyConfig,
): VehicleLookup {
  return {
    async find(context, vehicleId, now) {
      const stored = await repository(context).find(vehicleId);
      if (!stored) return null;
      const aged = ageVehicle(
        stored,
        { timeZone: context.storeTimeZone, now },
        policy.aging_threshold_days,
      );
      return { vehicle: vehicleView(aged), sourceStatus: stored.sourceStatus };
    },
    ownerForAudit,
  };
}
