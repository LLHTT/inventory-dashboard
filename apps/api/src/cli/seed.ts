// Loads the synthetic seed into an empty database: `pnpm --filter api seed`.
// With --if-empty, a database that holds data is left as it is, and that is no failure:
// the containers run this at every start. Nothing makes it write there (BR-19).
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { scryptPasswordHasher } from '../modules/auth';
import { DatabaseNotEmpty, loadSeed, seedFiles, seedStore } from '../modules/seed';
import { loadPolicy } from '../shared/config/policy';
import { loadDatabaseSettings } from '../shared/config/settings';
import { openConnection } from '../shared/db/connection';
import { describeError } from '../shared/db/errors';

const SEED_DIR = fileURLToPath(new URL('../../../../seed', import.meta.url));

let ifEmpty = false;
try {
  const { values } = parseArgs({ options: { 'if-empty': { type: 'boolean' } } });
  ifEmpty = values['if-empty'] ?? false;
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
  if (ifEmpty && error instanceof DatabaseNotEmpty) {
    console.log(error.message);
  } else {
    console.error(describeError(error));
    process.exitCode = 1;
  }
}
