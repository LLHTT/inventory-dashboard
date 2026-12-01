import { logActionResponseSchema, type LogActionRequest } from '@inventory/contracts';
import {
  useIsMutating,
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query';
import { ApiError, apiPost } from '../../shared/api';
import { useRefreshConfig } from '../../shared/config';
import { vehicleKeys } from './queryKeys';

interface Effects {
  /** Tells the app that another feature's data is out of date. */
  onActionLogged: () => void;
  /** The event is saved and the history shown includes it. */
  onSaved: () => void;
}

/** The only write of the screen: one request at a time per vehicle, never repeated. */
export function useLogAction(id: string, { onActionLogged, onSaved }: Effects) {
  const client = useQueryClient();
  const refreshConfig = useRefreshConfig();
  const mutationKey = vehicleKeys.logAction(id);
  // Held by the query cache, so it is still true after leaving the screen and returning.
  const saving = useIsMutating({ mutationKey }) > 0;
  // Also from the cache, so that a screen opened during a save learns how it ended.
  const last = useMutationState({
    filters: { mutationKey, exact: true },
    select: ({ state }) => ({ status: state.status, error: state.error }),
  }).at(-1);

  async function reread() {
    const filters = { queryKey: vehicleKeys.detail(id), exact: true };
    // A read still on its way may predate the save, also the first one of a new screen.
    await client.cancelQueries(filters);
    await client.invalidateQueries(filters);
  }

  const mutation = useMutation({
    mutationKey,
    mutationFn: (body: LogActionRequest) =>
      apiPost(`/vehicles/${id}/actions`, logActionResponseSchema, { body }),
    onSuccess: async () => {
      onActionLogged();
      await reread();
      onSaved();
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === 'INVALID_ACTION_CODE') {
        void refreshConfig();
      }
      void reread();
    },
  });

  return {
    saving,
    saved: last?.status === 'success',
    error: last?.status === 'error' ? last.error : null,
    /** Clears the result of the last save. */
    forget() {
      const cache = client.getMutationCache();
      for (const earlier of cache.findAll({ mutationKey, exact: true })) {
        if (earlier.state.status !== 'pending') cache.remove(earlier);
      }
    },
    save(body: LogActionRequest) {
      // Asked of the cache, which knows at once; the disabled button is drawn later.
      if (client.isMutating({ mutationKey }) === 0) mutation.mutate(body);
    },
  };
}
