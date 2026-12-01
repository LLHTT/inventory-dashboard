import type { UseQueryResult } from '@tanstack/react-query';

/**
 * How store data is kept current (BR-17): again on mount and focus, and every 60 seconds
 * while the page is visible. Nothing of a view that left the screen is kept.
 */
export const refreshing = {
  refetchInterval: 60_000,
  refetchIntervalInBackground: false,
  refetchOnMount: 'always',
  refetchOnWindowFocus: 'always',
  staleTime: 0,
  gcTime: 0,
} as const;

export type Region<T> =
  | { state: 'loading' }
  | { state: 'error'; retry: () => void }
  | { state: 'ready'; data: T };

/** Data of a failed refresh is never shown: the error replaces it. */
export function region<T>(query: UseQueryResult<T>): Region<T> {
  if (query.isError && !query.isFetching) {
    return { state: 'error', retry: () => void query.refetch() };
  }
  if (query.isError || query.data === undefined) return { state: 'loading' };
  return { state: 'ready', data: query.data };
}

/** One region that needs two answers. Retry repeats the ones that failed. */
export function both<A, B>(first: Region<A>, second: Region<B>): Region<[A, B]> {
  if (first.state === 'error' || second.state === 'error') {
    return {
      state: 'error',
      retry: () => {
        if (first.state === 'error') first.retry();
        if (second.state === 'error') second.retry();
      },
    };
  }
  if (first.state === 'loading' || second.state === 'loading') return { state: 'loading' };
  return { state: 'ready', data: [first.data, second.data] };
}
