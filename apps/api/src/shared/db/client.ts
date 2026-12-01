import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

/** How long the database may take before it counts as down. */
export const DATABASE_TIMEOUT_MS = 2000;

export function createDatabase(url: string, onIdleError: (error: Error) => void) {
  const pool = new pg.Pool({
    connectionString: url,
    connectionTimeoutMillis: DATABASE_TIMEOUT_MS,
  });
  // Without a listener, a dropped idle connection would stop the process. Only the message
  // is passed on: the driver's error carries the whole client, which a log would print.
  pool.on('error', (error) => onIdleError(new Error(error.message)));

  return {
    db: drizzle(pool),
    /** Fails if the database is down, or has not answered in time. */
    async ping(): Promise<void> {
      let timer: NodeJS.Timeout | undefined;
      // Connecting and querying each have a limit; this one covers both together.
      const deadline = new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('The database did not answer in time.')),
          DATABASE_TIMEOUT_MS,
        );
      });
      // The query limit is the health check's alone: other queries must not inherit it.
      const query: pg.QueryConfig & { query_timeout: number } = {
        text: 'select 1',
        query_timeout: DATABASE_TIMEOUT_MS,
      };
      try {
        await Promise.race([pool.query(query), deadline]);
      } finally {
        clearTimeout(timer);
      }
    },
    close: () => pool.end(),
  };
}
