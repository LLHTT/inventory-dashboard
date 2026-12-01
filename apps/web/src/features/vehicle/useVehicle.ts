import { vehicleDetailSchema, vehicleSchema } from '@inventory/contracts';
import { useQuery } from '@tanstack/react-query';
import { ApiError, apiGet } from '../../shared/api';
import { refreshing } from '../../shared/query';
import { vehicleKeys } from './queryKeys';

/** `null` when there is no such vehicle for this store. */
async function read(id: string, signal: AbortSignal) {
  try {
    return await apiGet(`/vehicles/${id}`, vehicleDetailSchema, { signal });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'NOT_FOUND') return null;
    throw error;
  }
}

/** One vehicle of the address. */
export function useVehicleView(id: string) {
  // Other text in the address is never sent, so it cannot reach another route.
  const known = vehicleSchema.shape.id.safeParse(id).success;
  const query = useQuery({
    ...refreshing,
    enabled: known,
    queryKey: vehicleKeys.detail(id),
    queryFn: ({ signal }) => read(id, signal),
  });
  const missing = !known || query.data === null;
  const stockNumber = query.isError ? undefined : query.data?.vehicle.stockNumber;
  const title = missing ? 'Vehicle not found' : stockNumber ? `Vehicle ${stockNumber}` : 'Vehicle';
  return { id, query, missing, title };
}

export type VehicleView = ReturnType<typeof useVehicleView>;
