import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

const CONNECT_TIMEOUT_MS = 10_000;

/** A pool for queries. Only connecting has a limit. */
export function openConnection(url: string) {
  const pool = new pg.Pool({ connectionString: url, connectionTimeoutMillis: CONNECT_TIMEOUT_MS });
  // A dropped idle connection fails the next query, which reports it. Unheard, the
  // event would stop the process and print the driver's whole client.
  pool.on('error', () => {});
  return { db: drizzle(pool), close: () => pool.end() };
}

export type Database = ReturnType<typeof openConnection>['db'];
