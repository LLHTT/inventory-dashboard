// Written only through the shared ActivityLog adapter. Insert only, like the action log.
import { foreignKey, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { user } from './auth';
import { oneOf } from './checks';

export const activityEvent = pgTable(
  'activity_event',
  {
    id: uuid().primaryKey(),
    storeId: uuid('store_id').notNull(),
    userId: uuid('user_id').notNull(),
    type: text().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    foreignKey({
      name: 'activity_event_user_same_store',
      columns: [table.userId, table.storeId],
      foreignColumns: [user.id, user.storeId],
    }),
    index('activity_event_store_created').on(table.storeId, table.createdAt),
    oneOf('activity_event_type', table.type, ['login', 'dashboard_view']),
  ],
);
