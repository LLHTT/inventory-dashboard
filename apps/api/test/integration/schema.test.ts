import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { openTestDatabase, type TestDatabase } from './support/database';
import {
  actionRow,
  activityRow,
  insert,
  insertStore,
  syncRunRow,
  vehicleRow,
} from './support/records';

let db: TestDatabase;
beforeAll(async () => {
  db = await openTestDatabase();
});
beforeEach(() => db.empty());
afterAll(() => db.close());

const refusedBy = (constraint: string) => ({ constraint });

describe('what the database accepts', () => {
  it('keeps the events of one store together', async () => {
    const own = await insertStore(db.pool);
    const other = await insertStore(db.pool);

    await insert(db.pool, 'action_event', actionRow(own));
    await insert(db.pool, 'activity_event', activityRow(own));

    await expect(
      insert(db.pool, 'action_event', actionRow({ ...own, vehicle: other.vehicle })),
    ).rejects.toMatchObject(refusedBy('action_event_vehicle_same_store'));
    await expect(
      insert(db.pool, 'action_event', actionRow({ ...own, user: other.user })),
    ).rejects.toMatchObject(refusedBy('action_event_user_same_store'));
    await expect(
      insert(db.pool, 'activity_event', activityRow({ ...own, user: other.user })),
    ).rejects.toMatchObject(refusedBy('activity_event_user_same_store'));
    await expect(
      insert(db.pool, 'import_exception', {
        id: own.vehicle,
        store_id: own.store,
        sync_run_id: other.syncRun,
        raw_row: JSON.stringify('row'),
        reason: 'UNPARSEABLE_ROW',
      }),
    ).rejects.toMatchObject(refusedBy('import_exception_run_same_store'));
  });

  it('requires the sync run counts to add up', async () => {
    const { store } = await insertStore(db.pool);

    await expect(
      insert(db.pool, 'sync_run', syncRunRow(store, { rows_received: 4 })),
    ).rejects.toMatchObject(refusedBy('sync_run_counts'));
  });

  it('allows one baseline for each store', async () => {
    const { store } = await insertStore(db.pool);
    const baseline = {
      store_id: store,
      taken_at: '2026-11-27T17:00:00Z',
      threshold: 90,
      aging_count: 1,
      aging_value: 100,
    };
    await insert(db.pool, 'baseline_snapshot', baseline);

    await expect(insert(db.pool, 'baseline_snapshot', baseline)).rejects.toMatchObject(
      refusedBy('baseline_snapshot_pkey'),
    );
  });

  it('does not require a unique VIN, in one store or across stores', async () => {
    const own = await insertStore(db.pool);
    const other = await insertStore(db.pool);
    const vin = 'SYNTHSHARED000001';

    await insert(db.pool, 'vehicle', vehicleRow(own.store, { vin }));
    await insert(db.pool, 'vehicle', vehicleRow(own.store, { vin }));
    await insert(db.pool, 'vehicle', vehicleRow(other.store, { vin }));
  });

  it.each([
    ['vehicle_vin_flag', { vin_flag: 'unknown' }],
    ['vehicle_status', { status: 'on hold' }],
    ['vehicle_inventory_type', { inventory_type: 'rental' }],
  ])('refuses a value outside %s', async (constraint, values) => {
    const { store } = await insertStore(db.pool);

    await expect(
      insert(db.pool, 'vehicle', vehicleRow(store, values)),
    ).rejects.toMatchObject(refusedBy(constraint));
  });

  it('refuses an unknown activity type', async () => {
    const ids = await insertStore(db.pool);

    await expect(
      insert(db.pool, 'activity_event', activityRow(ids, { type: 'logout' })),
    ).rejects.toMatchObject(refusedBy('activity_event_type'));
  });

  it('refuses a second account with the same sign-in name', async () => {
    const ids = await insertStore(db.pool);

    await expect(
      insert(db.pool, 'user', {
        id: ids.vehicle,
        store_id: ids.store,
        login_identifier: ids.user,
        credential: 'hash',
        display_name: 'Other',
        created_at: '2026-11-27T17:00:00Z',
      }),
    ).rejects.toMatchObject(refusedBy('user_login_identifier_unique'));
  });
});
