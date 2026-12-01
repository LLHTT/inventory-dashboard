export { importRows, takeBaseline } from './application/importRows';
export { COLUMNS } from '@inventory/domain/inventory';
export type { Vehicle } from '@inventory/domain/inventory';
export type { RejectedRow } from '@inventory/domain/inventory';
export type { CurrentActions, InventoryRepository } from './application/ports';
export { registerInventoryRoutes, type InventoryRouteDependencies } from './http/routes';
export {
  createVehicleLookup,
  type FoundVehicle,
  type VehicleLookup,
} from './application/vehicleLookup';
export { inventoryRepository, vehicleOwnerProbe } from './infrastructure/inventoryRepository';
