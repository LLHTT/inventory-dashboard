import { loadDatabaseSettings } from '../shared/config/settings';
import { migrateDatabase } from '../shared/db/migrate';

await migrateDatabase(loadDatabaseSettings(process.env).DATABASE_URL);
console.log('The database is up to date.');
