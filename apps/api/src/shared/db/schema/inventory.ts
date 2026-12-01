// Tables of the `inventory` module (docs/domain/data-model.md).
import { sql } from 'drizzle-orm';
import {
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { store } from './auth';
import { oneOf } from './checks';

const storeId = () =>
  uuid('store_id')
    .notNull()
    .references(() => store.id);

export const vehicle = pgTable(
  'vehicle',
  {
    id: uuid().primaryKey(),
    storeId: storeId(),
    // Not unique and never a key (BR-12).
    vin: text(),
    vinFlag: text('vin_flag').notNull(),
    stockNumber: text('stock_number'),
    make: text(),
    model: text(),
    modelYear: integer('model_year'),
    inventoryType: text('inventory_type'),
    sourceStatus: text('source_status'),
    status: text(),
    inStockSince: date('in_stock_since', { mode: 'string' }),
    listPrice: numeric('list_price'),
    rawRow: jsonb('raw_row').$type<string>().notNull(),
    dqCodes: text('dq_codes').array().notNull(),
  },
  (table) => [
    unique('vehicle_id_store_id').on(table.id, table.storeId),
    index('vehicle_store_status').on(table.storeId, table.status),
    oneOf('vehicle_vin_flag', table.vinFlag, ['valid', 'missing', 'invalid', 'duplicate']),
    oneOf('vehicle_status', table.status, ['in_stock', 'in_transit', 'sold']),
    oneOf('vehicle_inventory_type', table.inventoryType, [
      'new',
      'used',
      'cpo',
      'demo',
      'wholesale',
    ]),
  ],
);

export const syncRun = pgTable(
  'sync_run',
  {
    id: uuid().primaryKey(),
    storeId: storeId(),
    finishedAt: timestamp('finished_at', { withTimezone: true }).notNull(),
    rowsReceived: integer('rows_received').notNull(),
    rowsStored: integer('rows_stored').notNull(),
    rowsExcepted: integer('rows_excepted').notNull(),
  },
  (table) => [
    unique('sync_run_id_store_id').on(table.id, table.storeId),
    check(
      'sync_run_counts',
      sql`${table.rowsReceived} = ${table.rowsStored} + ${table.rowsExcepted}`,
    ),
  ],
);

export const importException = pgTable(
  'import_exception',
  {
    id: uuid().primaryKey(),
    storeId: storeId(),
    syncRunId: uuid('sync_run_id').notNull(),
    rawRow: jsonb('raw_row').$type<string>().notNull(),
    reason: text().notNull(),
  },
  (table) => [
    foreignKey({
      name: 'import_exception_run_same_store',
      columns: [table.syncRunId, table.storeId],
      foreignColumns: [syncRun.id, syncRun.storeId],
    }),
    index('import_exception_store').on(table.storeId),
    oneOf('import_exception_reason', table.reason, ['UNPARSEABLE_ROW', 'STORE_MISMATCH']),
  ],
);

/** The t0 values, written once for each store (MR-02). */
export const baselineSnapshot = pgTable('baseline_snapshot', {
  storeId: uuid('store_id')
    .primaryKey()
    .references(() => store.id),
  takenAt: timestamp('taken_at', { withTimezone: true }).notNull(),
  threshold: integer().notNull(),
  agingCount: integer('aging_count').notNull(),
  agingValue: numeric('aging_value').notNull(),
});
