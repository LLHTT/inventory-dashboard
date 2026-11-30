import { isCalendarDate, toStoreDate, type DateFormat, type Policy } from '../shared';
import { parseRow, type Row } from './row';
import {
  DQ_CODES,
  INVENTORY_TYPES,
  type DqCode,
  type RejectedRow,
  type Vehicle,
  type VinFlag,
} from './vehicle';

export interface ClassifyInput {
  storeId: string;
  storeCode: string;
  timeZone: string;
  /** The store date of the load. A later entry date is invalid. */
  runDate: string;
  rows: readonly string[];
  policy: Policy;
  idFor: (rowIndex: number, kind: 'vehicle' | 'exception') => string;
}

/** An empty value is missing; any other value is used as received. */
const received = (value: string) => (value.trim() === '' ? null : value);

// A timestamp without an offset is ambiguous, so the offset is required.
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

const readDate: Record<DateFormat, (value: string, timeZone: string) => string | null> = {
  'iso-date': (value) => (isCalendarDate(value) ? value : null),
  'iso-datetime': (value, timeZone) => {
    const date = DATE_TIME.exec(value)?.[1];
    if (!date || !isCalendarDate(date) || Number.isNaN(Date.parse(value))) return null;
    return toStoreDate(value, timeZone);
  },
};

/** BR-27: only the configured formats. */
function parseDate(value: string, formats: readonly DateFormat[], timeZone: string) {
  for (const format of formats) {
    const date = readDate[format](value, timeZone);
    if (date) return date;
  }
  return null;
}

function parsePrice(value: string): number | null {
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const price = Number(value);
  return price > 0 ? price : null;
}

function vehicleFrom(row: Row, rawRow: string, id: string, input: ClassifyInput): Vehicle {
  const codes = new Set<DqCode>();
  const { policy, timeZone, runDate } = input;

  const entry = received(row.in_stock_since);
  let inStockSince: string | null = null;
  if (entry === null) codes.add('MISSING_IN_STOCK_SINCE');
  else {
    const date = parseDate(entry, policy.source_date_formats, timeZone);
    if (date === null || date > runDate) codes.add('INVALID_IN_STOCK_SINCE');
    else inStockSince = date;
  }

  const listPrice = parsePrice(row.list_price);
  if (listPrice === null) codes.add('MISSING_PRICE');

  const sourceStatus = received(row.source_status);
  const mapping = policy.source_status_mapping;
  const status =
    sourceStatus !== null && Object.hasOwn(mapping, sourceStatus)
      ? (mapping[sourceStatus] ?? null)
      : null;
  if (status === null) codes.add('UNKNOWN_STATUS');

  const make = received(row.make);
  const model = received(row.model);
  if (make === null || model === null) codes.add('MISSING_MAKE_MODEL');

  const type = received(row.inventory_type);
  const inventoryType = INVENTORY_TYPES.find((known) => known === type) ?? null;
  if (type !== null && inventoryType === null) codes.add('UNKNOWN_INVENTORY_TYPE');

  const year = received(row.model_year);
  const modelYear = year !== null && /^\d{4}$/.test(year) ? Number(year) : null;
  if (year !== null && modelYear === null) codes.add('INVALID_MODEL_YEAR');

  const vin = received(row.vin);
  const vinFlag: VinFlag = vin === null ? 'missing' : vin.length !== 17 ? 'invalid' : 'valid';
  if (vinFlag === 'missing') codes.add('MISSING_VIN');
  if (vinFlag === 'invalid') codes.add('INVALID_VIN');

  return {
    id,
    storeId: input.storeId,
    vin,
    vinFlag,
    stockNumber: received(row.stock_number),
    make,
    model,
    modelYear,
    inventoryType,
    sourceStatus,
    status,
    inStockSince,
    listPrice,
    rawRow,
    dqCodes: [...codes],
  };
}

const inCodeOrder = (codes: DqCode[]) => DQ_CODES.filter((code) => codes.includes(code));

/** BR-14: duplicates are looked for among the vehicles of this store only. */
function flagDuplicates(vehicles: Vehicle[]): Vehicle[] {
  const counts = new Map<string, number>();
  for (const { vin, vinFlag } of vehicles) {
    if (vin !== null && vinFlag === 'valid') counts.set(vin, (counts.get(vin) ?? 0) + 1);
  }
  return vehicles.map((vehicle) => {
    const duplicate = vehicle.vinFlag === 'valid' && (counts.get(vehicle.vin ?? '') ?? 0) > 1;
    return {
      ...vehicle,
      vinFlag: duplicate ? 'duplicate' : vehicle.vinFlag,
      dqCodes: inCodeOrder(
        duplicate ? [...vehicle.dqCodes, 'DUPLICATE_VIN'] : vehicle.dqCodes,
      ),
    };
  });
}

/** The rows of one store's load: every row becomes a vehicle or an import exception (BR-24). */
export function classifyRows(input: ClassifyInput) {
  const vehicles: Vehicle[] = [];
  const exceptions: RejectedRow[] = [];
  input.rows.forEach((rawRow, index) => {
    const row = parseRow(rawRow);
    if (!row || row.store_code !== input.storeCode) {
      const reason = row ? 'STORE_MISMATCH' : 'UNPARSEABLE_ROW';
      exceptions.push({ id: input.idFor(index, 'exception'), rawRow, reason });
      return;
    }
    vehicles.push(vehicleFrom(row, rawRow, input.idFor(index, 'vehicle'), input));
  });
  return { vehicles: flagDuplicates(vehicles), exceptions };
}
