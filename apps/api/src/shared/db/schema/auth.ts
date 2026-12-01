// Tables of the `auth` module (docs/domain/data-model.md).
import { index, jsonb, pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';

export const store = pgTable('store', {
  id: uuid().primaryKey(),
  name: text().notNull(),
  timezone: text().notNull(),
});

export const user = pgTable(
  'user',
  {
    id: uuid().primaryKey(),
    storeId: uuid('store_id')
      .notNull()
      .references(() => store.id),
    loginIdentifier: text('login_identifier').notNull().unique(),
    /** A salted hash, never plain text (ADR-0012). */
    credential: text().notNull(),
    displayName: text('display_name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  // The target of the same-store keys of the event tables.
  (table) => [unique('user_id_store_id').on(table.id, table.storeId)],
);

export const session = pgTable(
  'session',
  {
    sid: text().primaryKey(),
    sess: jsonb().notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('session_expires_at').on(table.expiresAt)],
);
