import { logActionResponseSchema, type LogActionRequest } from '@inventory/contracts';
import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query';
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
  const reread = () =>
    client.invalidateQueries({ queryKey: vehicleKeys.detail(id), exact: true });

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
    saved: mutation.isSuccess,
    error: mutation.error,
    /** Clears the result of the last save. */
    forget: mutation.reset,
    save(body: LogActionRequest) {
      // Asked of the cache, which knows at once; the disabled button is drawn later.
      if (client.isMutating({ mutationKey }) === 0) mutation.mutate(body);
    },
  };
}
