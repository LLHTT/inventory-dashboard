import type { RouteDefinition } from '@inventory/contracts';
import type { MockContext, SeedUser } from './context';
import { MockError } from './errors';
import { withText, type Guard } from './storage';

export const IDLE_LIMIT = 8 * 3_600_000;
const ATTEMPT_WINDOW = 15 * 60_000;
const ATTEMPT_LIMIT = 5;

export interface Session {
  id: string;
  userId: string;
  storeId: string;
  csrfToken: string;
  /** Elapsed time of the last request. */
  lastSeenAt: number;
}

const isSession: Guard<Session> = (value): value is Session =>
  withText<Session>('id', 'userId', 'storeId', 'csrfToken')(value) &&
  typeof (value as Session).lastSeenAt === 'number';

// The mock keeps the current session itself, as a browser keeps a cookie (research R1).
const CURRENT = 'current-session';
const isCurrent = withText<{ id: string }>('id');

export function endSession({ records }: MockContext): void {
  const current = records.read(CURRENT, isCurrent);
  if (current) records.remove(`session:${current.id}`);
  records.remove(CURRENT);
}

export function startSession(context: MockContext, user: SeedUser): Session {
  endSession(context);
  const session = {
    id: crypto.randomUUID(),
    userId: user.id,
    storeId: user.storeId,
    csrfToken: crypto.randomUUID(),
    lastSeenAt: context.clock.elapsed(),
  };
  context.records.write(`session:${session.id}`, session);
  context.records.write(CURRENT, { id: session.id });
  return session;
}

/** The live session, kept alive by this request; null when there is none. */
function useSession(context: MockContext): Session | null {
  const current = context.records.read(CURRENT, isCurrent);
  const session = current && context.records.read(`session:${current.id}`, isSession);
  if (!session) return null;
  const now = context.clock.elapsed();
  if (now - session.lastSeenAt > IDLE_LIMIT) {
    endSession(context);
    return null;
  }
  const seen = { ...session, lastSeenAt: now };
  context.records.write(`session:${seen.id}`, seen);
  return seen;
}

/** Session first, then the anti-forgery token, before any input is read. */
export function guard(
  context: MockContext,
  route: RouteDefinition,
  request: Request,
): Session | null {
  if (!route.session) return null;
  const session = useSession(context);
  if (!session) throw new MockError('UNAUTHENTICATED');
  if (route.csrf && request.headers.get('x-csrf-token') !== session.csrfToken) {
    throw new MockError('CSRF');
  }
  return session;
}

const isAttempts: Guard<{ times: number[] }> = (value): value is { times: number[] } =>
  Array.isArray((value as { times?: unknown } | null)?.times);

/** Refused attempts are not counted, so the limit lifts when the window has passed. */
export function countSignInAttempt({ records, clock }: MockContext, loginIdentifier: string) {
  const key = `attempts:${loginIdentifier}`;
  const now = clock.elapsed();
  const recent = (records.read(key, isAttempts)?.times ?? []).filter(
    (time) => now - time < ATTEMPT_WINDOW,
  );
  if (recent.length >= ATTEMPT_LIMIT) throw new MockError('RATE_LIMITED');
  records.write(key, { times: [...recent, now] });
}
