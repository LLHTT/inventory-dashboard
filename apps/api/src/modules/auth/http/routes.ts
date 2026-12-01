import { loginRequestSchema, type LoginRequest, type Me } from '@inventory/contracts';
import { normalizeIP } from '@fastify/rate-limit';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { createHash } from 'node:crypto';
import { ApiError } from '../../../shared/http/apiError';
import { registerRoute } from '../../../shared/http/route';
import { createLogin, type LoginDependencies } from '../application/login';
import type { Account } from '../application/ports';

const ATTEMPTS = 5;
const WINDOW_MS = 15 * 60_000;
const LOGGED_NAME = 100;
const LIMIT_KEYS = 100_000;

/** A short key for each address and name, however long the name is. */
const limitKey = (ip: string, loginIdentifier: string) =>
  createHash('sha256')
    // One IPv6 network holds more addresses than any limit could count apart.
    .update(JSON.stringify([normalizeIP(ip), loginIdentifier]))
    .digest('base64url');

/**
 * Gives the request a new session with its own ID, so that one planted before sign-in is
 * worthless. The old one is left alone here: it goes only once the sign-in has succeeded,
 * and two sign-ins of one browser then both succeed. The first write holds the user and the
 * token secret, so that requests that run at once, each saving the session as it found it,
 * cannot lose them.
 */
async function startSession(
  app: FastifyInstance,
  request: FastifyRequest,
  reply: FastifyReply,
  account: Account,
) {
  // An empty cookie value gives the request a session that no store holds yet.
  await new Promise<void>((resolve) => app.decryptSession('', request, () => resolve()));
  request.session.userId = account.user.id;
  request.session.storeId = account.store.id;
  reply.generateCsrf();
  await request.session.save();
}

/** The session of one sign-in: the new one starts, then the old one is removed. */
function newSession(app: FastifyInstance, request: FastifyRequest, reply: FastifyReply) {
  const old = request.session.isPersisted() ? request.session.sessionStoreId : null;
  const removalFailed = (error: unknown) =>
    request.log.warn({ err: error }, 'A session was not removed.');
  return {
    start: (account: Account) => startSession(app, request, reply, account),
    end: () => request.session.destroy().catch(removalFailed),
    async removeOld() {
      if (old === null) return;
      await new Promise<void>((resolve) =>
        request.sessionStore.destroy(old, (error) => {
          if (error) removalFailed(error);
          resolve();
        }),
      );
    },
  };
}

export interface AuthRouteDependencies extends LoginDependencies {
  /** Housekeeping at sign-in. */
  deleteExpiredSessions: () => Promise<void>;
  sessionCookie: string;
  /** The session cookie is sent over HTTPS only. */
  secureCookie: boolean;
}

/** The sign-in name is logged, the password never. */
const loginFailed = (request: FastifyRequest, reason: string) => {
  const parsed = loginRequestSchema.safeParse(request.body);
  request.log.warn(
    {
      event: 'auth.login_failed',
      reason,
      loginIdentifier: parsed.data?.loginIdentifier.slice(0, LOGGED_NAME),
      ip: request.ip,
    },
    'A sign-in was refused.',
  );
};

export function registerAuthRoutes(app: FastifyInstance, dependencies: AuthRouteDependencies) {
  const login = createLogin(dependencies);
  const { sessionCookie, secureCookie, deleteExpiredSessions } = dependencies;

  registerRoute(
    app,
    'login',
    async (request, reply) => {
      const { loginIdentifier, password } = request.body as LoginRequest;
      if (secureCookie && request.protocol !== 'https') {
        // The cookie would not be sent, and the manager would stay signed out.
        request.log.error('COOKIE_SECURE is true, but the request did not arrive over HTTPS.');
        throw new ApiError('INTERNAL');
      }
      const session = newSession(app, request, reply);
      const account = await login(loginIdentifier, password, session);
      if (!account) {
        loginFailed(request, 'bad_credentials');
        throw new ApiError('INVALID_CREDENTIALS');
      }
      await session.removeOld();
      await deleteExpiredSessions().catch((error: unknown) =>
        request.log.warn({ err: error }, 'Expired sessions were not removed.'),
      );
      return account;
    },
    {
      config: {
        rateLimit: {
          max: ATTEMPTS,
          timeWindow: WINDOW_MS,
          // The keys kept: they are short, and a flood of names must not push one out.
          cache: LIMIT_KEYS,
          // Needs the parsed body, which holds the sign-in name.
          hook: 'preHandler',
          keyGenerator: (request: FastifyRequest) =>
            limitKey(request.ip, (request.body as LoginRequest).loginIdentifier),
          onExceeded: (request: FastifyRequest) => loginFailed(request, 'rate_limited'),
          errorResponseBuilder: () => new ApiError('RATE_LIMITED'),
        },
      },
    },
  );

  registerRoute(app, 'logout', async (request, reply) => {
    await request.session.destroy();
    return reply.clearCookie(sessionCookie, { path: '/' }).code(204).send();
  });

  registerRoute(app, 'me', async (request, reply) => {
    const { user, store } = request.signedIn!;
    return { user, store, csrfToken: reply.generateCsrf() } satisfies Me;
  });
}
