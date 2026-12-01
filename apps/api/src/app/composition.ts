// Manual dependency injection: the one place that joins ports to their adapters.
import {
  databaseAccounts,
  databaseSessionStore,
  scryptPasswordHasher,
} from '../modules/auth';
import { systemClock, type Clock } from '../shared/clock';
import { loadPolicy } from '../shared/config/policy';
import type { Settings } from '../shared/config/settings';
import { databaseActivityLog } from '../shared/db/activityLog';
import type { Database } from '../shared/db/connection';
import type { ServerDependencies } from './server';

export function composeDependencies({
  db,
  settings,
  clock = systemClock,
}: {
  db: Database;
  settings: Pick<Settings, 'SESSION_SECRET' | 'COOKIE_SECURE' | 'TRUSTED_PROXY'>;
  clock?: Clock;
}): Omit<ServerDependencies, 'ping' | 'logger'> {
  const sessions = databaseSessionStore(db, clock);
  return {
    policy: loadPolicy(),
    trustedProxy: settings.TRUSTED_PROXY,
    session: {
      store: sessions,
      secret: settings.SESSION_SECRET,
      secure: settings.COOKIE_SECURE,
    },
    auth: {
      accounts: databaseAccounts(db),
      hasher: scryptPasswordHasher,
      activity: databaseActivityLog(db, clock),
      deleteExpiredSessions: sessions.deleteExpired,
    },
  };
}
