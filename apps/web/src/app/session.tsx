import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router';
import { forgetSession, hasCsrfToken, onUnauthenticated } from '../shared/api';

const CHANNEL = 'inventory-session';

// Returning to the window counts too, not only a change of page visibility.
focusManager.setEventListener((handleFocus) => {
  const listener = () => handleFocus();
  window.addEventListener('visibilitychange', listener);
  window.addEventListener('focus', listener);
  return () => {
    window.removeEventListener('visibilitychange', listener);
    window.removeEventListener('focus', listener);
  };
});

const newClient = () =>
  new QueryClient({
    defaultOptions: {
      // 'always': without a connection a request fails and says so, instead of waiting.
      queries: { retry: false, networkMode: 'always', refetchOnWindowFocus: false },
      mutations: { networkMode: 'always' },
    },
  });

interface Session {
  /** Discards everything held for this session and tells the other tabs. */
  renew: () => void;
  /** The manager this tab last showed, kept across sessions and in memory only. */
  manager: string | undefined;
  showing: (manager: string) => void;
}

const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('No SessionProvider.');
  return session;
}

/**
 * One query cache per session. Ending a session replaces it, so a late answer can only
 * reach the old one, and no screen keeps what it held.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState(() => ({ id: 0, client: newClient() }));
  const client = useRef(current.client);
  const channel = useRef<BroadcastChannel>(null);
  const navigate = useNavigate();
  const [manager, showing] = useState<string>();

  const discard = useCallback(() => {
    forgetSession();
    const old = client.current;
    const next = newClient();
    client.current = next;
    void old.cancelQueries();
    old.clear();
    setCurrent(({ id }) => ({ id: id + 1, client: next }));
  }, []);

  const renew = useCallback(() => {
    discard();
    channel.current?.postMessage('changed');
  }, [discard]);

  useEffect(() => {
    const opened = new BroadcastChannel(CHANNEL);
    opened.onmessage = discard;
    channel.current = opened;
    return () => {
      channel.current = null;
      opened.close();
    };
  }, [discard]);

  useEffect(
    () =>
      onUnauthenticated(() => {
        const { pathname, search } = window.location;
        // The sign-in screen asks whether there is a session; "no" changes nothing there.
        if (pathname === '/login') return;
        const next = encodeURIComponent(pathname + search);
        // Only a tab that saw the session has news for the others.
        const end = hasCsrfToken() ? renew : discard;
        void navigate(`/login?next=${next}`, { replace: true });
        end();
      }),
    [discard, navigate, renew],
  );

  return (
    <SessionContext.Provider value={{ renew, manager, showing }}>
      <QueryClientProvider key={current.id} client={current.client}>
        {children}
      </QueryClientProvider>
    </SessionContext.Provider>
  );
}
