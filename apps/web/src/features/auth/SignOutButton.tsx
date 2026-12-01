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
      {/* Not disabled while pending: that would drop the keyboard focus. */}
      <Button variant="secondary" onClick={() => logout.isPending || logout.mutate()}>
        Sign out
      </Button>
    </div>
  );
}
