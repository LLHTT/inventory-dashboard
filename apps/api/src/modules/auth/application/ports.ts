import type { LoginResponse } from '@inventory/contracts';
import type { StoreScope } from '../../../shared/storeScope';

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  /** False for a wrong password and for a hash that cannot be read. */
  verify(password: string, hash: string): Promise<boolean>;
}

/** A user and their store, as the app shows them. */
export type Account = LoginResponse;

export interface Accounts {
  /** The one lookup without a store: sign-in does not know it yet (constitution XI). */
  findForSignIn(
    loginIdentifier: string,
  ): Promise<{ account: Account; credential: string } | null>;
  /** The accounts of one store. */
  inStore(scope: StoreScope): {
    find(userId: string): Promise<Account | null>;
    /** The names of these users of the store, by ID. */
    displayNames(userIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
  };
}
