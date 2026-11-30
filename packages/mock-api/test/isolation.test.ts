import { dataQualitySchema, inventoryPageSchema } from '@inventory/contracts';
import { describe, expect, it } from 'vitest';
import { loadSeed } from '../src/seed/load';
import { A, B, other, useMock, type Manager } from './helpers';
import { isolationCases } from './isolationCases';

const storeIndex: Record<Manager, number> = { [A]: 0, [B]: 1 };

describe('store isolation (simulated by the mock)', () => {
  const mock = useMock();

  /** Everything that identifies one store's records. */
  function recordsOf(manager: Manager) {
    const { seed } = mock.context();
    const loaded = loadSeed(seed, mock.context().policy());
    const store = seed.stores[storeIndex[manager]];
    if (!store) throw new Error('Missing store.');
    const vehicles = loaded.vehicles.filter((vehicle) => vehicle.storeId === store.id);
    const users = seed.users.filter((user) => user.storeId === store.id);
    return {
      vehicleId: vehicles[0]?.id ?? '',
      markers: [
        store.id,
        store.name,
        ...users.flatMap((user) => [user.id, user.displayName]),
        ...vehicles.flatMap((vehicle) => [vehicle.id, vehicle.rawRow]),
        ...loaded.exceptions.filter((entry) => entry.storeId === store.id).map((entry) => entry.id),
      ],
    };
  }

  /** The stored events of a store, which no request of the other store may change. */
  const eventsOf = (manager: Manager) => {
    const storeId = mock.context().seed.stores[storeIndex[manager]]?.id ?? '';
    return Object.entries(mock.snapshot()).filter(
      ([key, value]) => /:(action|activity):/.test(key) && String(value).includes(storeId),
    );
  };

  describe.each([A, B] as const)('%s', (manager) => {
    it.each(isolationCases)(
      'BR-40: $route returns and changes only the own store',
      async ({ route, request, status }) => {
        await mock.signIn(other(manager));
        await mock.call('inventory');
        const own = await mock.signIn(manager);
        const foreign = recordsOf(other(manager));
        const before = eventsOf(other(manager));

        const response = await mock.call(route, request(own, foreign));

        expect(response.status).toBe(status);
        expect(foreign.markers.filter((marker) => response.text.includes(marker))).toEqual([]);
        expect(eventsOf(other(manager))).toEqual(before);
      },
    );
  });

  it.each(['storeId', 'store_id', 'store'])(
    'BR-40: a %s parameter cannot select another store',
    async (parameter) => {
      await mock.signIn(A);
      const storeB = mock.context().seed.stores[1]?.id ?? '';
      const response = await mock.call('inventory', { query: { [parameter]: storeB } });

      expect(response.status).toBe(422);
    },
  );

  it('AC-17: (simulated) a VIN in both stores is not flagged and reveals nothing', async () => {
    const seen = new Map<string, Set<string>>();
    for (const manager of [A, B] as const) {
      await mock.signIn(manager);
      const dataQuality = await mock.call('dataQuality');
      const list = await mock.call('inventory');
      const items = inventoryPageSchema.parse(list.body).items;
      for (const item of items.filter((vehicle) => vehicle.vin === 'SYNTHSHARED000001')) {
        expect(item.vinFlag).toBe('valid');
        expect(item.dqCodes).not.toContain('DUPLICATE_VIN');
        seen.set('SYNTHSHARED000001', (seen.get('SYNTHSHARED000001') ?? new Set()).add(item.id));
      }
      const flagged = dataQualitySchema
        .parse(dataQuality.body)
        .vehicles.filter((vehicle) => vehicle.vin === 'SYNTHSHARED000001');
      expect(flagged).toEqual([]);
      const foreign = recordsOf(other(manager));
      expect(foreign.markers.filter((marker) => list.text.includes(marker))).toEqual([]);
    }
    expect(seen.get('SYNTHSHARED000001')?.size).toBe(2);
  });
});
