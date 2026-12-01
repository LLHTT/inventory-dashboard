import { inventoryPageSchema } from '@inventory/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../../shared/api';
import { refreshing } from '../../shared/query';
import { inventoryKeys } from './queryKeys';
import { useInventorySearch } from './useInventorySearch';

/** The view of the address: its filters, page and the inventory that matches them. */
export function useInventoryView() {
  const search = useInventorySearch();
  const query = useQuery({
    ...refreshing,
    queryKey: inventoryKeys.page(search.query ?? ''),
    queryFn: ({ signal }) =>
      apiGet(search.query ? `/inventory?${search.query}` : '/inventory', inventoryPageSchema, {
        signal,
      }),
    // A filter that cannot be sent shows no results rather than other ones.
    enabled: search.query !== null,
  });
  return { search, query };
}

export type InventoryView = ReturnType<typeof useInventoryView>;
