// The seed tool writes every store's tables: the one unscoped writer (constitution XI).
import { sql } from 'drizzle-orm';
import type { PgTable } from 'drizzle-orm/pg-core';
import type { Database } from '../../../shared/db/connection';
import {
  actionEvent,
  activityEvent,
  baselineSnapshot,
  importException,
  store,
  syncRun,
  user,
  vehicle,
} from '../../../shared/db/schema';
import type { SeedStore } from '../application/ports';

export const DOMAIN_TABLES = [
  store,
  user,
  vehicle,
  actionEvent,
  syncRun,
  importException,
  baselineSnapshot,
  activityEvent,
];

// One statement holds a limited number of values.
const BATCH = 500;

export function seedStore(db: Database): SeedStore {
  return {
    transaction: (work) =>
      db.transaction(async (tx) => {
        async function insert<T extends PgTable>(table: T, records: T['$inferInsert'][]) {
          for (let at = 0; at < records.length; at += BATCH) {
            await tx.insert(table).values(records.slice(at, at + BATCH));
          }
        }

        return work({
          async isEmpty() {
            // A second load waits here until the first has finished, then sees its data.
            await tx.execute(sql`lock table ${store} in exclusive mode`);
            for (const table of DOMAIN_TABLES) {
              const found = await tx.select({ one: sql`1` }).from(table as PgTable).limit(1);
              if (found.length > 0) return false;
            }
            return true;
          },
          insertStores: (records) => insert(store, records),
          insertUsers: (records) => insert(user, records),
          insertSyncRuns: (records) => insert(syncRun, records),
          insertVehicles: (records) =>
            insert(
              vehicle,
              records.map(({ listPrice, ...record }) => ({
                ...record,
                listPrice: listPrice === null ? null : String(listPrice),
              })),
            ),
          insertImportExceptions: (records) => insert(importException, records),
          insertBaselines: (records) =>
            insert(
              baselineSnapshot,
              records.map((record) => ({ ...record, agingValue: String(record.agingValue) })),
            ),
          insertActions: (records) => insert(actionEvent, records),
        });
      }),
  };
}
