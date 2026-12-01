// Direct inserts, to test what the database itself accepts.
import { randomUUID } from 'node:crypto';
import type pg from 'pg';

export async function insert(pool: pg.Pool, table: string, values: Record<string, unknown>) {
  const columns = Object.keys(values);
  const places = columns.map((_, i) => `$${i + 1}`).join(', ');
  await pool.query(
    `insert into "${table}" (${columns.join(', ')}) values (${places})`,
    Object.values(values),
  );
}

const NOW = '2026-11-27T17:00:00Z';

/** A store with one user, vehicle and sync run. */
export async function insertStore(pool: pg.Pool) {
  const ids = {
    store: randomUUID(),
    user: randomUUID(),
    vehicle: randomUUID(),
    syncRun: randomUUID(),
  };
  await insert(pool, 'store', { id: ids.store, name: 'Store', timezone: 'America/New_York' });
  await insert(pool, 'user', {
    id: ids.user,
    store_id: ids.store,
    login_identifier: ids.user,
    credential: 'hash',
    display_name: 'Manager',
    created_at: NOW,
  });
  await insert(pool, 'vehicle', vehicleRow(ids.store, { id: ids.vehicle }));
  await insert(pool, 'sync_run', syncRunRow(ids.store, { id: ids.syncRun }));
  return ids;
}

export const vehicleRow = (storeId: string, values: Record<string, unknown> = {}) => ({
  id: randomUUID(),
  store_id: storeId,
  vin_flag: 'valid',
  raw_row: JSON.stringify('row'),
  dq_codes: [],
  ...values,
});

export const syncRunRow = (storeId: string, values: Record<string, unknown> = {}) => ({
  id: randomUUID(),
  store_id: storeId,
  finished_at: NOW,
  rows_received: 3,
  rows_stored: 2,
  rows_excepted: 1,
  ...values,
});

export const actionRow = (
  ids: { store: string; user: string; vehicle: string },
  values: Record<string, unknown> = {},
) => ({
  id: randomUUID(),
  store_id: ids.store,
  vehicle_id: ids.vehicle,
  user_id: ids.user,
  action_code: 'UNDER_REVIEW',
  created_at: NOW,
  in_stock_since_at_event: '2026-08-01',
  days_in_stock_at_event: 118,
  threshold_at_event: 90,
  ...values,
});

export const activityRow = (
  ids: { store: string; user: string },
  values: Record<string, unknown> = {},
) => ({
  id: randomUUID(),
  store_id: ids.store,
  user_id: ids.user,
  type: 'login',
  created_at: NOW,
  ...values,
});
