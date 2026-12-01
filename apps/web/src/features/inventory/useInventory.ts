import { inventoryPageSchema } from '@inventory/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../../shared/api';
import { refreshing } from '../../shared/query';
import { inventoryKeys } from './queryKeys';
import { useInventorySearch } from './useInventorySearch';

/** The view of the address: its filters, page and the inventory that matches them. */
export function useInventoryView() {
  const search = useInventorySearch();
  // A filter that cannot be sent is left out: the store's sync facts are still true, and
  // the results of this answer are not shown.
  const query = search.query ?? '';
  const inventory = useQuery({
    ...refreshing,
    queryKey: inventoryKeys.page(query),
    queryFn: ({ signal }) =>
      apiGet(query ? `/inventory?${query}` : '/inventory', inventoryPageSchema, { signal }),
  });
  return { search, query: inventory };
}

export type InventoryView = ReturnType<typeof useInventoryView>;
