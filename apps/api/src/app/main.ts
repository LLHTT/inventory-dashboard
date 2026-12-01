// Starts the API: `pnpm --filter api start`.
import { loadSettings } from '../shared/config/settings';
import { createDatabase } from '../shared/db/client';
import { buildServer } from './server';

const settings = loadSettings(process.env);
const database = createDatabase(settings.DATABASE_URL, (error) =>
  app.log.error({ err: error }, 'A database connection failed.'),
);
const app = buildServer({ ping: database.ping, logger: { level: settings.LOG_LEVEL } });
app.addHook('onClose', database.close);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void app.close());
}

// This machine only. The containers of Phase 12 need another address.
await app.listen({ port: settings.PORT, host: '127.0.0.1' });
