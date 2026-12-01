import { useQueryClient } from '@tanstack/react-query';
import { inventoryKeys } from './queryKeys';

/** For the app, when another feature changes what the list shows. */
export function useRefreshInventory() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: inventoryKeys.all });
}
