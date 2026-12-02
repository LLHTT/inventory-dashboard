import { dataQualitySchema, inventoryPageSchema } from '@inventory/contracts';
import { describe, expect, it } from 'vitest';
import type { Seed } from '../src/context';
import { loadSeed } from '../src/seed/load';
import { loadPolicy } from '../src/config';
import { seed as demoSeed } from '../src/seed';
import { A, useMock } from './helpers';

const [store] = demoSeed.stores;
if (!store) throw new Error('Missing store.');

const row = (stock: string, status = 'available') =>
  `${store.code},${stock},SYNTHFIXTURE${stock.padStart(5, '0')},Ford,Focus,2022,used,${status},2026-08-01,100`;

/** The 10 rows of acceptance test 14: 8 vehicles, one unparseable, one of another store. */
const tenRows: Seed = {
  ...demoSeed,
  rows: {
    [store.id]: [
      ...['1', '2', '3', '4', '5', '6', '7'].map((stock) => row(stock)),
      row('8', 'sold'),
      'not a row',
      row('9').replace(store.code, 'elsewhere'),
    ],
  },
  actions: [],
};

describe('data quality route (simulated by the mock)', () => {
  describe('with ten rows', () => {
    const mock = useMock({ seed: tenRows });

    it('AC-14: (simulated) stores 8 vehicles and 2 listed import exceptions', async () => {
      await mock.signIn(A);
      const loaded = loadSeed(tenRows, loadPolicy());
      const run = loaded.syncRuns.find((entry) => entry.storeId === store.id);
      const result = dataQualitySchema.parse((await mock.call('dataQuality')).body);
      const list = inventoryPageSchema.parse((await mock.call('inventory')).body);

      expect(loaded.vehicles.filter((vehicle) => vehicle.storeId === store.id)).toHaveLength(8);
      expect(run).toMatchObject({ rowsReceived: 10, rowsStored: 8, rowsExcepted: 2 });
      expect(result.importExceptions.map((entry) => entry.reason).sort()).toEqual([
        'STORE_MISMATCH',
        'UNPARSEABLE_ROW',
      ]);
      expect(result.importExceptions.map((entry) => entry.rawRow)).toContain('not a row');
      expect(
        result.importExceptions.find((entry) => entry.reason === 'STORE_MISMATCH')?.rawRow,
      ).toBeNull();
      expect(list.synthetic).toBe(true);
    });
  });

  describe('with the demo data', () => {
    const mock = useMock();

    it('BR-25: lists every vehicle with a code, sold ones included', async () => {
      await mock.signIn(A);
      const result = dataQualitySchema.parse((await mock.call('dataQuality')).body);
      const expected = loadSeed(demoSeed, loadPolicy()).vehicles.filter(
        (vehicle) => vehicle.storeId === store.id && vehicle.dqCodes.length > 0,
      );

      expect(result.vehicles.map((vehicle) => vehicle.id).sort()).toEqual(
        expected.map((vehicle) => vehicle.id).sort(),
      );
      expect(result.vehicles.some((vehicle) => vehicle.status === 'sold')).toBe(true);
      expect(result.vehicles.every((vehicle) => vehicle.rawRow.startsWith(store.code))).toBe(true);
    });
  });
});
