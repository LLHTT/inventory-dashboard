import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { LoginForm, useSessionCheck } from '../features/auth';
import { ApiError } from '../shared/api';
import { Card, PageLayout, StateView } from '../shared/design-system/ui';
import { KeepFocus } from '../shared/focus';
import { region } from '../shared/query';
import { nextAddress } from './nextAddress';
import { useSession } from './session';

export function LoginRoute() {
  const [params] = useSearchParams();
  const next = nextAddress(params.get('next'));
  const navigate = useNavigate();
  const { renew } = useSession();
  const check = useSessionCheck();
  const session = region(check);
  const signedOut = check.error instanceof ApiError && check.error.code === 'UNAUTHENTICATED';

  // A signed-in manager has no use for this screen.
  if (check.data && !check.isError) return <Navigate to={next} replace />;

  function signedIn() {
    renew();
    void navigate(next, { replace: true });
  }

  return (
    <PageLayout title="Sign in">
      <div className="mx-auto w-full max-w-form">
        <KeepFocus>
          {signedOut ? (
            <Card>
              <LoginForm onSignedIn={signedIn} />
            </Card>
          ) : session.state === 'error' ? (
            <StateView
              state="error"
              message="Your session could not be checked."
              onRetry={session.retry}
            />
          ) : (
            <StateView state="loading" message="Checking your session…" />
          )}
        </KeepFocus>
      </div>
    </PageLayout>
  );
}
