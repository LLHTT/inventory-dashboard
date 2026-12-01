import { useQueryClient } from '@tanstack/react-query';
import { configKeys } from './queryKeys';

/** Reads the configuration again, as after an action has been retired. */
export function useRefreshConfig() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: configKeys.all });
}
