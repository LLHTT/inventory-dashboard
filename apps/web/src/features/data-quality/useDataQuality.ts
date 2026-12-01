import { dataQualitySchema } from '@inventory/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../../shared/api';
import { refreshing } from '../../shared/query';
import { dataQualityKeys } from './queryKeys';

export function useDataQuality() {
  return useQuery({
    ...refreshing,
    queryKey: dataQualityKeys.all,
    queryFn: ({ signal }) => apiGet('/data-quality', dataQualitySchema, { signal }),
  });
}
