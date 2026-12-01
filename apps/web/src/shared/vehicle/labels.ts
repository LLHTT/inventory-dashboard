// How a vehicle's received codes are named. Wording only: no rule is decided here.
import type { Vehicle } from '@inventory/contracts';

export const STATUS_LABEL: Record<NonNullable<Vehicle['status']>, string> = {
  in_stock: 'In stock',
  in_transit: 'In transit',
  sold: 'Sold',
};

export const TYPE_LABEL: Record<NonNullable<Vehicle['inventoryType']>, string> = {
  new: 'New',
  used: 'Used',
  cpo: 'Certified pre-owned',
  demo: 'Demo',
  wholesale: 'Wholesale',
};

export const VIN_MARK: Record<Vehicle['vinFlag'], string | null> = {
  valid: null,
  missing: 'Missing VIN',
  invalid: 'Invalid VIN',
  duplicate: 'Duplicate VIN',
};
