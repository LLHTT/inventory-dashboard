import { Button } from '../../shared/design-system/ui';
import { useLogout } from './useLogout';

export function SignOutButton({ onSignedOut }: { onSignedOut: () => void }) {
  const logout = useLogout(onSignedOut);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {logout.isError && (
        <p role="alert" className="text-sm">
          Sign-out failed. You are still signed in.
        </p>
      )}
      <Button variant="secondary" disabled={logout.isPending} onClick={() => logout.mutate()}>
        Sign out
      </Button>
    </div>
  );
}
