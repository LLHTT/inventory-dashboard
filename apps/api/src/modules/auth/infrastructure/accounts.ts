import { eq, inArray } from 'drizzle-orm';
import type { Database } from '../../../shared/db/connection';
import { store, user } from '../../../shared/db/schema/auth';
import { inScope } from '../../../shared/db/scope';
import type { Account, Accounts } from '../application/ports';

const columns = {
  userId: user.id,
  loginIdentifier: user.loginIdentifier,
  displayName: user.displayName,
  storeId: store.id,
  storeName: store.name,
  timezone: store.timezone,
};

type Row = { [Key in keyof typeof columns]: string };

const account = (row: Row): Account => ({
  user: { id: row.userId, loginIdentifier: row.loginIdentifier, displayName: row.displayName },
  store: { id: row.storeId, name: row.storeName, timezone: row.timezone },
});

export function databaseAccounts(db: Database): Accounts {
  const select = () =>
    db
      .select({ ...columns, credential: user.credential })
      .from(user)
      .innerJoin(store, eq(store.id, user.storeId));

  return {
    async findForSignIn(loginIdentifier) {
      // The database refuses this byte, and no account has it.
      if (loginIdentifier.includes('\0')) return null;
      const [row] = await select().where(eq(user.loginIdentifier, loginIdentifier));
      return row ? { account: account(row), credential: row.credential } : null;
    },
    inStore: (scope) => ({
      async find(userId) {
        const [row] = await select().where(inScope(scope, user.storeId, eq(user.id, userId)));
        return row ? account(row) : null;
      },
      async displayNames(userIds) {
        if (userIds.length === 0) return new Map();
        const rows = await db
          .select({ id: user.id, displayName: user.displayName })
          .from(user)
          .where(inScope(scope, user.storeId, inArray(user.id, [...userIds])));
        return new Map(rows.map((row) => [row.id, row.displayName]));
      },
    }),
  };
}
