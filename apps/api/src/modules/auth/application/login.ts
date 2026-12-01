// BR-39 and MR-01.
import type { ActivityLog } from '../../../shared/activityLog';
import type { Account, Accounts, PasswordHasher } from './ports';

export interface LoginDependencies {
  accounts: Accounts;
  hasher: PasswordHasher;
  activity: ActivityLog;
}

export function createLogin({ accounts, hasher, activity }: LoginDependencies) {
  // Checked when no user has the name, so that both refusals take as long.
  let decoy: Promise<string> | undefined;

  /** The account, or null for an unknown name and for a wrong password alike. */
  return async function login(
    loginIdentifier: string,
    password: string,
  ): Promise<Account | null> {
    const found = await accounts.findForSignIn(loginIdentifier);
    const credential = found?.credential ?? (await (decoy ??= hasher.hash('no such user')));
    const matches = await hasher.verify(password, credential);
    if (!found || !matches) return null;
    const { account } = found;
    // Before the session exists: a sign-in that cannot be recorded does not happen.
    await activity.record({
      type: 'login',
      userId: account.user.id,
      storeId: account.store.id,
    });
    return account;
  };
}
