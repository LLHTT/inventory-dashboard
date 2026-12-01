import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

const CONNECT_TIMEOUT_MS = 10_000;

/** Where the driver would connect with this address, without the password. */
export function describeTarget(url: string): string {
  // Not connected: the client only resolves the address, its parameters and defaults.
  const { database, host, port } = new pg.Client({ connectionString: url });
  return `${database} on ${host}:${port}`;
}

/** A pool for queries. Only connecting has a limit. */
export function openConnection(url: string) {
  const pool = new pg.Pool({ connectionString: url, connectionTimeoutMillis: CONNECT_TIMEOUT_MS });
  // A dropped idle connection fails the next query, which reports it. Unheard, the
  // event would stop the process and print the driver's whole client.
  pool.on('error', () => {});
  return { db: drizzle(pool), close: () => pool.end() };
}

export type Database = ReturnType<typeof openConnection>['db'];
