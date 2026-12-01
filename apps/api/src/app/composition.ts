// Manual dependency injection: the one place that joins ports to their adapters.
import {
  databaseAccounts,
  databaseSessionStore,
  scryptPasswordHasher,
} from '../modules/auth';
import { actionRepository, createCurrentActions } from '../modules/actions';
import {
  createVehicleLookup,
  inventoryRepository,
  vehicleOwnerProbe,
} from '../modules/inventory';
import type { PolicyConfig } from '@inventory/contracts';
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
  policy = loadPolicy(),
}: {
  db: Database;
  settings: Pick<Settings, 'SESSION_SECRET' | 'COOKIE_SECURE' | 'TRUSTED_PROXY'>;
  clock?: Clock;
  policy?: PolicyConfig;
}): Omit<ServerDependencies, 'ping' | 'logger'> {
  const sessions = databaseSessionStore(db, clock);
  const activity = databaseActivityLog(db, clock);
  const accounts = databaseAccounts(db);
  const inventory = inventoryRepository(db);
  const actions = actionRepository(db);
  return {
    policy,
    trustedProxy: settings.TRUSTED_PROXY,
    session: {
      store: sessions,
      secret: settings.SESSION_SECRET,
      secure: settings.COOKIE_SECURE,
    },
    auth: {
      accounts,
      hasher: scryptPasswordHasher,
      activity,
      deleteExpiredSessions: sessions.deleteExpired,
    },
    inventory: {
      repository: inventory,
      // The one place that joins the two modules (ADR-0010).
      currentActions: createCurrentActions(actions, policy),
      activity,
      clock,
    },
    actions: {
      repository: actions,
      vehicles: createVehicleLookup(inventory, vehicleOwnerProbe(db), policy),
      userNames: (scope, userIds) => accounts.inStore(scope).displayNames(userIds),
      clock,
    },
  };
}
