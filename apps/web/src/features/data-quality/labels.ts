// Plain words for the codes of BR-23 and the import exceptions. The code is shown too.
import type { DataQuality } from '@inventory/contracts';

type Code = DataQuality['vehicles'][number]['dqCodes'][number];
type Reason = DataQuality['importExceptions'][number]['reason'];

const PROBLEMS: Record<Code, string> = {
  MISSING_IN_STOCK_SINCE: 'No entry date',
  INVALID_IN_STOCK_SINCE: 'Unreadable or future entry date',
  MISSING_VIN: 'Missing VIN',
  INVALID_VIN: 'Invalid VIN',
  DUPLICATE_VIN: 'Duplicate VIN',
  MISSING_PRICE: 'No usable price',
  UNKNOWN_STATUS: 'Missing or unrecognised status',
  MISSING_MAKE_MODEL: 'No make or model',
  UNKNOWN_INVENTORY_TYPE: 'Unrecognised inventory type',
  INVALID_MODEL_YEAR: 'Unreadable model year',
};

const REASONS: Record<Reason, string> = {
  UNPARSEABLE_ROW: 'The row could not be read',
  STORE_MISMATCH: 'The row names another store',
};

export const problem = (code: Code) => `${PROBLEMS[code]} (${code})`;
export const reason = (value: Reason) => `${REASONS[value]} (${value})`;
