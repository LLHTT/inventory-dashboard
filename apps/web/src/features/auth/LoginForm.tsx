import type { ErrorCode } from '@inventory/contracts';
import { useState, type FormEvent } from 'react';
import { ApiError } from '../../shared/api';
import { Button, Input, StateView } from '../../shared/design-system/ui';
import { useLogin } from './useLogin';

const REFUSED: Partial<Record<ErrorCode, string>> = {
  INVALID_CREDENTIALS: 'The sign-in name or password is not correct.',
  RATE_LIMITED: 'Too many attempts. Wait 15 minutes and try again.',
};

const failure = (error: unknown) =>
  (error instanceof ApiError && error.code && REFUSED[error.code]) ||
  'Sign-in failed. Try again.';

export function LoginForm({ onSignedIn }: { onSignedIn: () => void }) {
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const login = useLogin(onSignedIn);

  function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (loginIdentifier && password && !login.isPending) {
      login.mutate({ loginIdentifier, password });
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-4">
      <Input
        label="Sign-in name"
        name="loginIdentifier"
        autoComplete="username"
        required
        value={loginIdentifier}
        onChange={setLoginIdentifier}
        error={submitted && !loginIdentifier ? 'Enter your sign-in name.' : undefined}
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={setPassword}
        error={submitted && !password ? 'Enter your password.' : undefined}
      />
      {login.isPending && <StateView state="loading" message="Signing in…" />}
      {login.isError && <StateView state="error" message={failure(login.error)} />}
      {/* Not disabled while pending: that would drop the keyboard focus. */}
      <Button type="submit">Sign in</Button>
    </form>
  );
}
