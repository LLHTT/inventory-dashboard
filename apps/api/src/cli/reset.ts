// Empties the database, in development only: `pnpm --filter api db:reset`.
import { assertDevelopment, databaseReset, resetDatabase } from '../modules/seed';
import { loadDatabaseSettings } from '../shared/config/settings';
import { openConnection } from '../shared/db/connection';
import { describeError } from '../shared/db/errors';

try {
  const environment = process.env.APP_ENV;
  // Refused before the database is even opened.
  assertDevelopment(environment);
  const url = loadDatabaseSettings(process.env).DATABASE_URL;
  const { pathname, hostname, port } = new URL(url);
  // Said before it happens, without the password.
  console.log(`Emptying ${pathname.slice(1)} on ${hostname}:${port || '5432'}.`);
  const connection = openConnection(url);
  try {
    await resetDatabase({ environment, database: databaseReset(connection.db) });
    console.log('The database is empty.');
  } finally {
    await connection.close();
  }
} catch (error) {
  console.error(describeError(error));
  process.exitCode = 1;
}
