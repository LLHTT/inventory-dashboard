// Without the database the backend tests fail; they are never skipped.
import { createDatabase } from '../../src/shared/db/client';
import { testDatabaseUrl } from './testDatabase';

export default async function setup(): Promise<void> {
  const database = createDatabase(testDatabaseUrl(), () => {});
  try {
    await database.ping();
  } catch (error) {
    throw new Error(
      'The test database cannot be reached. Start it: docker compose up -d --wait db',
      { cause: error },
    );
  } finally {
    await database.close();
  }
}
