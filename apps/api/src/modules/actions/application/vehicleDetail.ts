import type { PolicyConfig, VehicleDetail } from '@inventory/contracts';
import { canLogAction } from '@inventory/domain/actions';
import type { Clock } from '../../../shared/clock';
import type { RequestContext } from '../../../shared/requestContext';
import type { VehicleLookup } from '../../inventory';
import { currentOf, historyOf } from './history';
import type { ActionRepository, UserNames } from './ports';

export interface ActionDependencies {
  repository: ActionRepository;
  vehicles: VehicleLookup;
  userNames: UserNames;
  policy: PolicyConfig;
  clock: Clock;
}

/** Null for a vehicle that the session's store does not hold. */
export async function vehicleDetail(
  { repository, vehicles, userNames, policy, clock }: ActionDependencies,
  context: RequestContext,
  vehicleId: string,
): Promise<VehicleDetail | null> {
  const found = await vehicles.find(context, vehicleId, clock.now());
  if (!found) return null;
  const { vehicle, sourceStatus } = found;
  const events = await repository(context).forVehicles([vehicle.id]);
  return {
    vehicle: { ...vehicle, currentAction: currentOf(events, vehicle, context, policy) },
    sourceStatus,
    history: await historyOf(events, vehicle, context, policy, userNames),
    canLogAction: canLogAction(vehicle),
  };
}
