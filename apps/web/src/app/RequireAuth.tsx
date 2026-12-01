import { Activity, useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useMe } from '../features/auth';
import { ApiError } from '../shared/api';
import { PageLayout, StateView } from '../shared/design-system/ui';
import { region } from '../shared/query';
import { useSession } from './session';
import { SignedInContext } from './signedIn';

/** Nothing of a guarded screen is shown or requested before the session is known. */
export function RequireAuth() {
  const me = useMe();
  const { pathname, search, state } = useLocation();
  const session = region(me);
  const { manager, showing } = useSession();
  const user = session.state === 'ready' ? session.data.user.id : undefined;
  // The filters in the address, or kept with it for the way back, were chosen by the
  // manager shown before.
  const foreign = user !== undefined && manager !== undefined && manager !== user;
  const dropQuery = foreign && (search !== '' || state !== null);

  useEffect(() => {
    if (user !== undefined && !dropQuery) showing(user);
  }, [user, dropQuery, showing]);

  if (me.error instanceof ApiError && me.error.code === 'UNAUTHENTICATED') {
    const next = encodeURIComponent(pathname + search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (dropQuery) return <Navigate to={pathname} replace />;
  const ready = session.state === 'ready';
  return (
    <>
      {!ready && (
        <PageLayout title="Dashboard">
          {session.state === 'loading' ? (
            <StateView state="loading" message="Checking your session…" />
          ) : (
            <StateView
              state="error"
              message="Your session could not be checked."
              onRetry={session.retry}
            />
          )}
        </PageLayout>
      )}
      {/*
        A screen already open is hidden, not removed, so that typed text survives. While
        hidden, its effects are off, so it requests and refreshes nothing.
      */}
      {me.data && (
        <Activity mode={ready ? 'visible' : 'hidden'}>
          <SignedInContext.Provider value={me.data}>
            <Outlet />
          </SignedInContext.Provider>
        </Activity>
      )}
    </>
  );
}
