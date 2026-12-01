import { loginResponseSchema, type LoginRequest } from '@inventory/contracts';
import { useMutation } from '@tanstack/react-query';
import { apiPost } from '../../shared/api';

export function useLogin(onSignedIn: () => void) {
  return useMutation({
    mutationFn: (body: LoginRequest) => apiPost('/auth/login', loginResponseSchema, { body }),
    onSuccess: onSignedIn,
  });
}
