import { facetsSchema } from '@inventory/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../../shared/api';
import { refreshing } from '../../shared/query';
import { inventoryKeys } from './queryKeys';

export function useFacets() {
  return useQuery({
    ...refreshing,
    queryKey: inventoryKeys.facets,
    queryFn: ({ signal }) => apiGet('/inventory/facets', facetsSchema, { signal }),
  });
}
