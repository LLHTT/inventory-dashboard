import { healthStatusSchema } from '@inventory/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiGet } from '../../shared/api';
import { healthKeys } from './queryKeys';

export function useHealth() {
  return useQuery({
    queryKey: healthKeys.status,
    queryFn: () => apiGet('/health', healthStatusSchema),
  });
}
