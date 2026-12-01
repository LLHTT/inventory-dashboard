import { configSchema } from '@inventory/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../api';
import { refreshing } from '../query';
import { configKeys } from './queryKeys';

export function useConfig() {
  return useQuery({
    ...refreshing,
    queryKey: configKeys.all,
    queryFn: ({ signal }) => apiGet('/config', configSchema, { signal }),
  });
}
