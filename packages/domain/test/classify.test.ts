import { describe, expect, it } from 'vitest';
import { classifyRows, parseRow } from '../src/inventory';
import type { Policy } from '../src/shared';
import { policy, TODAY, ZONE } from './fixtures';

const base = {
  store_code: 'north',
  stock_number: 'N1',
  vin: '1HGCM82633A004352',
  make: 'Honda',
  model: 'Accord',
  model_year: '2022',
  inventory_type: 'used',
  source_status: 'available',
  in_stock_since: '2026-08-19',
  list_price: '20000',
};

const row = (changes: Partial<typeof base> = {}) => Object.values({ ...base, ...changes }).join(',');

function classify(rows: string[], rules: Policy = policy) {
  return classifyRows({
    storeId: 'store-a',
    storeCode: 'north',
    timeZone: ZONE,
    runDate: TODAY,
    rows,
    policy: rules,
    idFor: (index, kind) => `${kind}-${index}`,
  });
}

function one(changes: Partial<typeof base> = {}, rules?: Policy) {
  const [vehicle] = classify([row(changes)], rules).vehicles;
  if (!vehicle) throw new Error('no vehicle');
  return vehicle;
}

describe('row classification', () => {
  it('BR-24: turns a good row into a vehicle with its raw row and no code', () => {
    expect(one()).toEqual({
      id: 'vehicle-0',
      storeId: 'store-a',
      stockNumber: 'N1',
      vin: '1HGCM82633A004352',
      vinFlag: 'valid',
      make: 'Honda',
      model: 'Accord',
      modelYear: 2022,
      inventoryType: 'used',
      sourceStatus: 'available',
      status: 'in_stock',
      inStockSince: '2026-08-19',
      listPrice: 20000,
      rawRow: row(),
      dqCodes: [],
    });
  });

  it.each([
    ['available', 'in_stock'],
    ['in reconditioning', 'in_stock'],
    ['on hold', 'in_stock'],
    ['in transit', 'in_transit'],
    ['sold pending delivery', 'sold'],
    ['sold', 'sold'],
    ['wholesaled', 'sold'],
  ])('BR-01, BR-02: maps %s to %s and keeps the received value', (source, status) => {
    expect(one({ source_status: source })).toMatchObject({ sourceStatus: source, status });
  });

  it('AC-07: gives an unrecognised status no status and UNKNOWN_STATUS', () => {
    expect(one({ source_status: 'auction' })).toMatchObject({
      sourceStatus: 'auction',
      status: null,
      dqCodes: ['UNKNOWN_STATUS'],
    });
  });

  it.each(['', '  ', 'Available', 'constructor'])('BR-03: does not recognise status "%s"', (source) => {
    expect(one({ source_status: source }).status).toBeNull();
    expect(one({ source_status: source }).dqCodes).toContain('UNKNOWN_STATUS');
  });

  it('AC-15: empties an unreadable date and a zero price, keeps the raw values', () => {
    const vehicle = one({ in_stock_since: '19/08/2026', list_price: '0' });

    expect(vehicle).toMatchObject({ inStockSince: null, listPrice: null });
    expect(vehicle.rawRow).toContain('19/08/2026,0');
    expect(vehicle.dqCodes).toEqual(['INVALID_IN_STOCK_SINCE', 'MISSING_PRICE']);
  });

  it.each([
    [{ in_stock_since: '' }, 'MISSING_IN_STOCK_SINCE'],
    [{ in_stock_since: '2026-02-30' }, 'INVALID_IN_STOCK_SINCE'],
    [{ in_stock_since: '2026-11-28' }, 'INVALID_IN_STOCK_SINCE'],
    [{ in_stock_since: '2026-08-19T10:00:00Z' }, 'INVALID_IN_STOCK_SINCE'],
    [{ vin: '' }, 'MISSING_VIN'],
    [{ vin: '1HGCM826' }, 'INVALID_VIN'],
    [{ list_price: '' }, 'MISSING_PRICE'],
    [{ list_price: '-5' }, 'MISSING_PRICE'],
    [{ list_price: 'call' }, 'MISSING_PRICE'],
    [{ list_price: '10.999' }, 'MISSING_PRICE'],
    [{ make: '' }, 'MISSING_MAKE_MODEL'],
    [{ model: ' ' }, 'MISSING_MAKE_MODEL'],
    [{ inventory_type: 'rental' }, 'UNKNOWN_INVENTORY_TYPE'],
    [{ inventory_type: 'Used' }, 'UNKNOWN_INVENTORY_TYPE'],
    [{ model_year: '22' }, 'INVALID_MODEL_YEAR'],
    [{ model_year: '2022.5' }, 'INVALID_MODEL_YEAR'],
  ])('BR-23: %o raises %s only', (changes, code) => {
    expect(one(changes).dqCodes).toEqual([code]);
  });

  it.each([{ in_stock_since: TODAY }, { list_price: '0.50' }, { model_year: '1000' }])(
    'BR-23: %o raises nothing',
    (changes) => {
      expect(one(changes).dqCodes).toEqual([]);
    },
  );

  it('BR-23: an empty inventory type or model year is empty without a code', () => {
    expect(one({ inventory_type: '', model_year: '' })).toMatchObject({
      inventoryType: null,
      modelYear: null,
      dqCodes: [],
    });
  });

  it('BR-26: leaves an invalid value empty and never fills it in', () => {
    expect(
      one({ inventory_type: 'rental', model_year: 'new', make: '', stock_number: '' }),
    ).toMatchObject({ inventoryType: null, modelYear: null, make: null, stockNumber: null });
  });

  it('BR-27: reads a date only in a configured format', () => {
    const both: Policy = { ...policy, source_date_formats: ['iso-date', 'iso-datetime'] };

    expect(one({ in_stock_since: '2026-08-19T02:00:00Z' }, both).inStockSince).toBe('2026-08-18');
    // Without an offset the instant is ambiguous.
    expect(one({ in_stock_since: '2026-08-19T02:00:00' }, both).inStockSince).toBeNull();
    expect(one({ in_stock_since: '2026-02-30T02:00:00Z' }, both).inStockSince).toBeNull();
  });

  it('BR-13: flags the first VIN problem that applies', () => {
    const { vehicles } = classify([
      row({ vin: '' }),
      row({ vin: 'SHORT' }),
      row({ vin: 'SHORT' }),
      row({ vin: 'DUPLICATE00000001' }),
      row({ vin: 'DUPLICATE00000001', source_status: 'sold' }),
      row({ vin: 'duplicate00000001' }),
    ]);

    expect(vehicles.map((vehicle) => vehicle.vinFlag)).toEqual([
      'missing',
      'invalid',
      'invalid',
      'duplicate',
      'duplicate',
      'valid',
    ]);
    expect(vehicles[4]?.dqCodes).toEqual(['DUPLICATE_VIN']);
  });

  it('BR-14: finds duplicates within the rows of one store only', () => {
    expect(classify([row()]).vehicles[0]?.vinFlag).toBe('valid');
    expect(classify([row()]).vehicles[0]?.vinFlag).toBe('valid');
  });

  it.each([
    ['too few columns', 'north,N1,VIN', 'UNPARSEABLE_ROW'],
    ['too many columns', `${row()},extra`, 'UNPARSEABLE_ROW'],
    ['an empty line', '', 'UNPARSEABLE_ROW'],
    ['an unclosed quote', row({ model: '"Accord' }), 'UNPARSEABLE_ROW'],
    ['a quote inside a value', row({ model: 'Acc"ord' }), 'UNPARSEABLE_ROW'],
    ['another store', row({ store_code: 'harbor' }), 'STORE_MISMATCH'],
    ['no store', row({ store_code: '' }), 'STORE_MISMATCH'],
  ])('BR-24: stores %s as an import exception', (_case, line, reason) => {
    expect(classify([line])).toEqual({
      vehicles: [],
      exceptions: [{ id: 'exception-0', rawRow: line, reason }],
    });
  });

  it('BR-24: reads quoted values', () => {
    expect(parseRow(row({ model: '"Accord, ""Sport"""' }))?.model).toBe('Accord, "Sport"');
  });
});
