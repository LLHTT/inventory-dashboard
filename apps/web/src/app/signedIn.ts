import type { LoginResponse } from '@inventory/contracts';
import { createContext, useContext } from 'react';

export const SignedInContext = createContext<LoginResponse | null>(null);

/** The manager and store of a guarded screen. */
export function useSignedIn(): LoginResponse {
  const signedIn = useContext(SignedInContext);
  if (!signedIn) throw new Error('This screen needs RequireAuth.');
  return signedIn;
}
