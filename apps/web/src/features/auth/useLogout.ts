import { useMutation } from '@tanstack/react-query';
import { ApiError, apiPost } from '../../shared/api';

export function useLogout(onSignedOut: () => void) {
  return useMutation({
    mutationFn: async () => {
      try {
        await apiPost('/auth/logout', null, { reportUnauthenticated: false });
      } catch (error) {
        // No session is what signing out is for.
        if (!(error instanceof ApiError && error.code === 'UNAUTHENTICATED')) throw error;
      }
    },
    onSuccess: onSignedOut,
  });
}
