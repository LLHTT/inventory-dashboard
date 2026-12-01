// BR-39 and MR-01.
import type { ActivityLog } from '../../../shared/activityLog';
import type { Account, Accounts, PasswordHasher } from './ports';

export interface LoginDependencies {
  accounts: Accounts;
  hasher: PasswordHasher;
  activity: ActivityLog;
}

/** The session of the request that signs in. */
export interface NewSession {
  /** Stored before it resolves. */
  start(account: Account): Promise<void>;
  /** Never fails: a failure is only logged. */
  end(): Promise<void>;
}

export function createLogin({ accounts, hasher, activity }: LoginDependencies) {
  // Checked when no user has the name, so that both refusals take as long.
  let decoy: Promise<string> | undefined;
  const unknownName = () =>
    (decoy ??= hasher.hash('no such user').catch((error: unknown) => {
      decoy = undefined;
      throw error;
    }));

  /** The account, or null for an unknown name and for a wrong password alike. */
  return async function login(
    loginIdentifier: string,
    password: string,
    session: NewSession,
  ): Promise<Account | null> {
    const found = await accounts.findForSignIn(loginIdentifier);
    const credential = found?.credential ?? (await unknownName());
    const matches = await hasher.verify(password, credential);
    if (!found || !matches) return null;
    const { account } = found;
    await session.start(account);
    try {
      await activity.record({
        type: 'login',
        userId: account.user.id,
        storeId: account.store.id,
      });
    } catch (error) {
      // A sign-in that cannot be recorded does not happen.
      await session.end();
      throw error;
    }
    return account;
  };
}
