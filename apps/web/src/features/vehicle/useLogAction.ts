import { logActionResponseSchema, type LogActionRequest } from '@inventory/contracts';
import {
  useIsMutating,
  useMutation,
  useMutationState,
  useQueryClient,
  type Mutation,
} from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { ApiError, apiPost } from '../../shared/api';
import { useRefreshConfig } from '../../shared/config';
import { vehicleKeys } from './queryKeys';
import { newSubmissionKey, type Submission } from './submissionKey';

/** Saves whose result a screen has shown. A later visit does not repeat them. */
const shown = new WeakSet<Mutation>();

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
  // The submission not yet known to be saved. It lives as long as the draft: saving the
  // same content again sends its key again, and leaving the vehicle drops both.
  const unsaved = useRef<Submission | null>(null);
  // Held by the query cache, so it is still true after leaving the screen and returning.
  const saving = useIsMutating({ mutationKey }) > 0;
  const filters = { mutationKey, exact: true };
  const [earlier] = useState(
    () =>
      new Set(
        client
          .getMutationCache()
          .findAll(filters)
          .filter((save) => shown.has(save)),
      ),
  );
  // From the cache, so that a screen opened during or after a save learns how it ended.
  const last = useMutationState({
    filters,
    select: (save) => ({
      save: save as Mutation,
      status: save.state.status,
      error: save.state.error,
    }),
  })
    .filter(({ save }) => !earlier.has(save))
    .at(-1);

  useEffect(() => {
    if (last && last.status !== 'pending') shown.add(last.save);
  });

  async function reread() {
    const detail = { queryKey: vehicleKeys.detail(id), exact: true };
    // A read still on its way may predate the save, also the first one of a new screen.
    await client.cancelQueries(detail);
    await client.invalidateQueries(detail);
  }

  const mutation = useMutation({
    mutationKey,
    // Kept until it is replaced or the session ends, never dropped while on screen.
    gcTime: Infinity,
    mutationFn: ({ body, key }: { body: LogActionRequest; key: string }) =>
      apiPost(`/vehicles/${id}/actions`, logActionResponseSchema, {
        body,
        idempotencyKey: key,
      }),
    onSuccess: async () => {
      unsaved.current = null;
      onActionLogged();
      await reread();
      onSaved();
    },
    onError: (error) => {
      // The key names other content on the server: the next try needs its own.
      if (error instanceof ApiError && error.code === 'IDEMPOTENCY_CONFLICT') {
        unsaved.current = null;
      }
      if (error instanceof ApiError && error.code === 'INVALID_ACTION_CODE') {
        void refreshConfig();
      }
      // The form stays disabled until the history to check is current.
      return reread();
    },
  });

  return {
    saving,
    saved: last?.status === 'success',
    error: last?.status === 'error' ? last.error : null,
    /** Clears the result of the last save. */
    forget() {
      const cache = client.getMutationCache();
      for (const save of cache.findAll(filters)) {
        if (save.state.status !== 'pending') cache.remove(save);
      }
    },
    save(body: LogActionRequest) {
      // Asked of the cache, which knows at once; the disabled button is drawn later.
      if (client.isMutating({ mutationKey }) > 0) return;
      const content = JSON.stringify([body.actionCode, body.note ?? null]);
      if (unsaved.current?.content !== content) {
        unsaved.current = { content, key: newSubmissionKey() };
      }
      mutation.mutate({ body, key: unsaved.current.key });
    },
  };
}
