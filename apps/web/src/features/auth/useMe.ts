import { meSchema, type LoginResponse } from '@inventory/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiGet, setCsrfToken } from '../../shared/api';
import { refreshing } from '../../shared/query';
import { authKeys } from './queryKeys';

async function readMe({ signal }: { signal: AbortSignal }): Promise<LoginResponse> {
  const { user, store, csrfToken } = await apiGet('/auth/me', meSchema, { signal });
  // An answer to a session that has ended must not leave its token behind.
  signal.throwIfAborted();
  setCsrfToken(csrfToken);
  return { user, store };
}

/** The signed-in manager and store. A guarded screen keeps it current. */
export function useMe() {
  return useQuery({ ...refreshing, queryKey: authKeys.me, queryFn: readMe });
}

/** Asked once, by the sign-in screen, so that a form being typed in is not replaced. */
export function useSessionCheck() {
  return useQuery({ queryKey: authKeys.me, queryFn: readMe, gcTime: 0 });
}
