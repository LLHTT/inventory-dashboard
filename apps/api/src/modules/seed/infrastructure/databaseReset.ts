// TRUNCATE fires no row trigger, so it empties the append-only logs too (ADR-0005).
import { sql } from 'drizzle-orm';
import type { Database } from '../../../shared/db/connection';
import { session } from '../../../shared/db/schema';
import type { DatabaseReset } from '../application/resetDatabase';
import { DOMAIN_TABLES } from './seedStore';

export const databaseReset = (db: Database): DatabaseReset => ({
  async emptyAll() {
    const tables = sql.join(
      [...DOMAIN_TABLES, session].map((table) => sql`${table}`),
      sql`, `,
    );
    await db.execute(sql`truncate ${tables} restart identity cascade`);
  },
});
