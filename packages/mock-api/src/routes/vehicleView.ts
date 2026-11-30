import type { CurrentAction, Vehicle as VehicleView } from '@inventory/contracts';
import { actionLabel, ageVehicle, currentAction, type Aging, type Vehicle } from '@inventory/domain';
import type { MockContext } from '../context';
import type { storeData } from '../data';
import type { ActionEvent } from '../seed/load';

type StoreData = ReturnType<typeof storeData>;

/** A store's vehicles with their days and aging on the current store date. */
export function agedVehicles(context: MockContext, data: StoreData) {
  const clock = { timeZone: data.store.timezone, now: context.clock.now() };
  const threshold = context.policy().aging_threshold_days;
  return data.vehicles().map((vehicle) => ageVehicle(vehicle, clock, threshold));
}

/** AR-04 and AR-11: the current action of one vehicle, composed from both rule folders. */
export function currentOf(
  context: MockContext,
  data: StoreData,
  vehicle: Vehicle,
  events: readonly ActionEvent[],
): CurrentAction {
  const own = events.filter((event) => event.vehicleId === vehicle.id);
  const event = currentAction(own, vehicle.inStockSince, data.store.timezone);
  if (!event) return null;
  return { code: event.actionCode, label: actionLabel(event.actionCode, context.policy()) };
}

/** Only the contracted fields, so that nothing else of a record leaves the mock. */
export const toView = (vehicle: Vehicle & Aging, current: CurrentAction): VehicleView => ({
  id: vehicle.id,
  stockNumber: vehicle.stockNumber,
  vin: vehicle.vin,
  vinFlag: vehicle.vinFlag,
  make: vehicle.make,
  model: vehicle.model,
  modelYear: vehicle.modelYear,
  inventoryType: vehicle.inventoryType,
  status: vehicle.status,
  listPrice: vehicle.listPrice,
  inStockSince: vehicle.inStockSince,
  daysInStock: vehicle.daysInStock,
  isAging: vehicle.isAging,
  agingStartDate: vehicle.agingStartDate,
  dqCodes: vehicle.dqCodes,
  currentAction: current,
});
