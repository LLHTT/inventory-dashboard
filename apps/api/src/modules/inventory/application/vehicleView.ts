import type { Vehicle as VehicleView } from '@inventory/contracts';
import type { Aging } from '@inventory/domain/inventory';
import type { StoredVehicle } from './ports';

/** Only the contracted fields, so that nothing else of a record leaves the API. */
export const vehicleView = (
  vehicle: StoredVehicle & Aging,
): Omit<VehicleView, 'currentAction'> => ({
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
});
