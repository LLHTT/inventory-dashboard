import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const migrationsFolder = fileURLToPath(new URL('./migrations', import.meta.url));

const CONNECT_TIMEOUT_MS = 10_000;

/**
 * Applies the migrations that the database does not have yet. Only connecting has a
 * limit: a migration may take long.
 */
export async function migrateDatabase(
  url: string,
  connectTimeoutMs = CONNECT_TIMEOUT_MS,
): Promise<void> {
  const pool = new pg.Pool({ connectionString: url, connectionTimeoutMillis: connectTimeoutMs });
  try {
    await migrate(drizzle(pool), { migrationsFolder });
  } finally {
    await pool.end();
  }
}
