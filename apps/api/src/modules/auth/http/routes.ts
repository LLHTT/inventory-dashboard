import { loginRequestSchema, type LoginRequest, type Me } from '@inventory/contracts';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { createHash } from 'node:crypto';
import { ApiError } from '../../../shared/http/apiError';
import { registerRoute } from '../../../shared/http/route';
import { createLogin, type LoginDependencies } from '../application/login';
import type { Account } from '../application/ports';

const ATTEMPTS = 5;
const WINDOW_MS = 15 * 60_000;
const LOGGED_NAME = 100;

/** A short key for each address and name, however long the name is. */
const limitKey = (ip: string, loginIdentifier: string) =>
  createHash('sha256').update(JSON.stringify([ip, loginIdentifier])).digest('base64url');

/**
 * A new session with its own ID, so that one planted before sign-in is worthless. The old
 * one is removed rather than replaced: two sign-ins of one browser then both succeed. The
 * first write holds the user and the token secret, so that requests that run at once, each
 * saving the session as it found it, cannot lose them.
 */
async function startSession(
  app: FastifyInstance,
  request: FastifyRequest,
  reply: FastifyReply,
  account: Account,
) {
  if (request.session.isPersisted()) await request.session.destroy();
  // An empty cookie value gives the request a session that no store holds yet.
  await new Promise<void>((resolve) => app.decryptSession('', request, () => resolve()));
  request.session.userId = account.user.id;
  request.session.storeId = account.store.id;
  reply.generateCsrf();
  await request.session.save();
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

  const newSession = (request: FastifyRequest, reply: FastifyReply) => ({
    start: (account: Account) => startSession(app, request, reply, account),
    end: () => request.session.destroy(),
  });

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
      await deleteExpiredSessions().catch((error: unknown) =>
        request.log.warn({ err: error }, 'Expired sessions were not removed.'),
      );
      const account = await login(loginIdentifier, password, newSession(request, reply));
      if (!account) {
        loginFailed(request, 'bad_credentials');
        throw new ApiError('INVALID_CREDENTIALS');
      }
      return account;
    },
    {
      config: {
        rateLimit: {
          max: ATTEMPTS,
          timeWindow: WINDOW_MS,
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
