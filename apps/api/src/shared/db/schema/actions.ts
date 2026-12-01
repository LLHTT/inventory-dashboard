// The table of the `actions` module (docs/domain/data-model.md). Insert and read only:
// a trigger of the migrations refuses an update or a delete (constitution II).
import { date, foreignKey, index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { vehicle } from './inventory';

export const actionEvent = pgTable(
  'action_event',
  {
    id: uuid().primaryKey(),
    storeId: uuid('store_id').notNull(),
    vehicleId: uuid('vehicle_id').notNull(),
    userId: uuid('user_id').notNull(),
    actionCode: text('action_code').notNull(),
    note: text(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    inStockSinceAtEvent: date('in_stock_since_at_event', { mode: 'string' }).notNull(),
    daysInStockAtEvent: integer('days_in_stock_at_event').notNull(),
    thresholdAtEvent: integer('threshold_at_event').notNull(),
    /** Names the submission that created the event, if it named itself. */
    idempotencyKey: text('idempotency_key'),
  },
  (table) => [
    // Decides which of two requests with one key creates the event. No key never clashes.
    uniqueIndex('action_event_user_key').on(table.userId, table.idempotencyKey),
    // Both keys carry the store, so an event cannot join two stores.
    foreignKey({
      name: 'action_event_vehicle_same_store',
      columns: [table.vehicleId, table.storeId],
      foreignColumns: [vehicle.id, vehicle.storeId],
    }),
    foreignKey({
      name: 'action_event_user_same_store',
      columns: [table.userId, table.storeId],
      foreignColumns: [user.id, user.storeId],
    }),
    index('action_event_history').on(table.storeId, table.vehicleId, table.createdAt, table.id),
  ],
);
