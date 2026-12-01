// Loads the synthetic seed into an empty database: `pnpm --filter api seed`.
import { fileURLToPath } from 'node:url';
import { scryptPasswordHasher } from '../modules/auth';
import { loadSeed, seedFiles, seedStore } from '../modules/seed';
import { loadPolicy } from '../shared/config/policy';
import { loadDatabaseSettings } from '../shared/config/settings';
import { openConnection } from '../shared/db/connection';
import { describeError } from '../shared/db/errors';

const SEED_DIR = fileURLToPath(new URL('../../../../seed', import.meta.url));

try {
  const connection = openConnection(loadDatabaseSettings(process.env).DATABASE_URL);
  try {
    const report = await loadSeed({
      source: seedFiles(SEED_DIR),
      store: seedStore(connection.db),
      hasher: scryptPasswordHasher,
      policy: loadPolicy(),
      now: () => new Date(),
    });
    for (const { storeCode, rowsReceived, rowsStored, rowsExcepted } of report) {
      console.log(
        `${storeCode}: ${rowsReceived} rows received, ${rowsStored} stored, ${rowsExcepted} excepted`,
      );
    }
    console.log('The synthetic seed is loaded.');
  } finally {
    await connection.close();
  }
} catch (error) {
  console.error(describeError(error));
  process.exitCode = 1;
}
