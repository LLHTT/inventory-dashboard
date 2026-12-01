// AR-04 and AR-11, for the `inventory` list (ADR-0010).
import type { PolicyConfig } from '@inventory/contracts';
import { actionLabel, currentAction } from '@inventory/domain/actions';
import type { CurrentActions } from '../../inventory';
import type { ActionRepository, StoredEvent } from './ports';

export function createCurrentActions(
  repository: ActionRepository,
  policy: PolicyConfig,
): CurrentActions {
  return {
    async of(context, vehicles) {
      const events = await repository(context).forVehicles(vehicles.map(({ id }) => id));
      const byVehicle = new Map<string, StoredEvent[]>();
      for (const event of events) {
        const own = byVehicle.get(event.vehicleId);
        if (own) own.push(event);
        else byVehicle.set(event.vehicleId, [event]);
      }
      return new Map(
        vehicles.flatMap(({ id, inStockSince }) => {
          const event = currentAction<StoredEvent>(
            byVehicle.get(id) ?? [],
            inStockSince,
            context.storeTimeZone,
          );
          if (!event) return [];
          // A retired code keeps its label (AR-08).
          const label = actionLabel(event.actionCode, policy);
          return [[id, { code: event.actionCode, label }] as const];
        }),
      );
    },
  };
}
