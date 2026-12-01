import { describe, expect, it } from 'vitest';
import { migrateDatabase } from '../../src/shared/db/migrate';
import { testDatabaseUrl } from './testDatabase';

describe('migrations', () => {
  it('applies to the database, also when it is already up to date', async () => {
    await expect(migrateDatabase(testDatabaseUrl())).resolves.toBeUndefined();
    await expect(migrateDatabase(testDatabaseUrl())).resolves.toBeUndefined();
  });
});
