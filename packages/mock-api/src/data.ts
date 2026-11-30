// Every read is limited to one store, taken from the session (constitution XI).
import type { MockContext } from './context';
import { MockError } from './errors';
import type { Session } from './session';

export function storeData(context: MockContext, session: Session) {
  const { storeId } = session;
  const { seed } = context;
  const loaded = context.loaded();
  const own = <T extends { storeId: string }>(records: readonly T[]) =>
    records.filter((record) => record.storeId === storeId);

  const store = seed.stores.find((entry) => entry.id === storeId);
  const user = own(seed.users).find((entry) => entry.id === session.userId);
  const syncRun = own(loaded.syncRuns)[0];
  // A session of data that no longer exists is not a valid session.
  if (!store || !user || !syncRun) throw new MockError('UNAUTHENTICATED');

  return {
    store,
    user,
    syncRun,
    vehicles: () => own(loaded.vehicles),
    importExceptions: () => own(loaded.exceptions),
    userName: (userId: string) =>
      own(seed.users).find((entry) => entry.id === userId)?.displayName,
    actionEvents: () => own([...loaded.actions, ...context.actionLog()]),
  };
}
