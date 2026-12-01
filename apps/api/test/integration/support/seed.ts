// The seed use case with its real adapters, against the test database.
import { fileURLToPath } from 'node:url';
import { scryptPasswordHasher } from '../../../src/modules/auth';
import { loadSeed, seedFiles, seedStore, type SeedDependencies } from '../../../src/modules/seed';
import { loadPolicy } from '../../../src/shared/config/policy';
import { openConnection } from '../../../src/shared/db/connection';

export const SEED_DIR = fileURLToPath(new URL('../../../../../seed', import.meta.url));
/** The store date of both stores is 2026-11-27, the date the seed was written for. */
export const LOADED_AT = new Date('2026-11-27T17:00:00.000Z');

export function seedHarness(databaseUrl: string) {
  const connection = openConnection(databaseUrl);
  const dependencies = (overrides: Partial<SeedDependencies> = {}): SeedDependencies => ({
    source: seedFiles(SEED_DIR),
    store: seedStore(connection.db),
    hasher: scryptPasswordHasher,
    policy: loadPolicy(),
    now: () => LOADED_AT,
    ...overrides,
  });
  return {
    connection,
    dependencies,
    load: (overrides?: Partial<SeedDependencies>) => loadSeed(dependencies(overrides)),
    close: () => connection.close(),
  };
}
