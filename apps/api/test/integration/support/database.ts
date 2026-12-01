// The test database: migrated once for each file, emptied before each test.
import pg from 'pg';
import { migrateDatabase } from '../../../src/shared/db/migrate';
import { testDatabaseUrl } from '../testDatabase';

const TABLES = [
  'activity_event',
  'action_event',
  'baseline_snapshot',
  'import_exception',
  'sync_run',
  'vehicle',
  'session',
  '"user"',
  'store',
];

export async function openTestDatabase() {
  const url = testDatabaseUrl();
  await migrateDatabase(url);
  const pool = new pg.Pool({ connectionString: url });
  return {
    url,
    pool,
    async empty(): Promise<void> {
      await pool.query(`truncate ${TABLES.join(', ')} restart identity cascade`);
    },
    /** The number of rows of every table, by name. */
    async counts(): Promise<Record<string, number>> {
      const entries = await Promise.all(
        TABLES.map(async (table) => {
          const { rows } = await pool.query<{ n: string }>(`select count(*) as n from ${table}`);
          return [table.replaceAll('"', ''), Number(rows[0]?.n)] as const;
        }),
      );
      return Object.fromEntries(entries);
    },
    close: () => pool.end(),
  };
}

export type TestDatabase = Awaited<ReturnType<typeof openTestDatabase>>;
