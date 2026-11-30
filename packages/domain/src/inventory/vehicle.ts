import type { VehicleStatus } from '../shared';

export const INVENTORY_TYPES = ['new', 'used', 'cpo', 'demo', 'wholesale'] as const;
export type InventoryType = (typeof INVENTORY_TYPES)[number];

export type VinFlag = 'valid' | 'missing' | 'invalid' | 'duplicate';

/** BR-23, in the order the codes are listed. */
export const DQ_CODES = [
  'MISSING_IN_STOCK_SINCE',
  'INVALID_IN_STOCK_SINCE',
  'MISSING_VIN',
  'INVALID_VIN',
  'DUPLICATE_VIN',
  'MISSING_PRICE',
  'UNKNOWN_STATUS',
  'MISSING_MAKE_MODEL',
  'UNKNOWN_INVENTORY_TYPE',
  'INVALID_MODEL_YEAR',
] as const;
export type DqCode = (typeof DQ_CODES)[number];

export type ImportExceptionReason = 'UNPARSEABLE_ROW' | 'STORE_MISMATCH';

/** One received row. A value that is missing or unusable is null, never filled in. */
export interface Vehicle {
  id: string;
  storeId: string;
  vin: string | null;
  vinFlag: VinFlag;
  stockNumber: string | null;
  make: string | null;
  model: string | null;
  modelYear: number | null;
  inventoryType: InventoryType | null;
  sourceStatus: string | null;
  status: VehicleStatus | null;
  inStockSince: string | null;
  listPrice: number | null;
  rawRow: string;
  dqCodes: DqCode[];
}

export interface RejectedRow {
  id: string;
  rawRow: string;
  reason: ImportExceptionReason;
}
