import { loginRequestSchema, type LoginRequest, type Me } from '@inventory/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { ApiError } from '../../../shared/http/apiError';
import { registerRoute } from '../../../shared/http/route';
import { createLogin, type LoginDependencies } from '../application/login';

const ATTEMPTS = 5;
const WINDOW_MS = 15 * 60_000;

export interface AuthRouteDependencies extends LoginDependencies {
  /** Housekeeping at sign-in. */
  deleteExpiredSessions: () => Promise<void>;
  sessionCookie: string;
}

/** The sign-in name is logged, the password never. */
const loginFailed = (request: FastifyRequest, reason: string) => {
  const parsed = loginRequestSchema.safeParse(request.body);
  request.log.warn(
    {
      event: 'auth.login_failed',
      reason,
      loginIdentifier: parsed.data?.loginIdentifier,
      ip: request.ip,
    },
    'A sign-in was refused.',
  );
};

export function registerAuthRoutes(app: FastifyInstance, dependencies: AuthRouteDependencies) {
  const login = createLogin(dependencies);
  const { sessionCookie, deleteExpiredSessions } = dependencies;

  registerRoute(
    app,
    'login',
    async (request) => {
      const { loginIdentifier, password } = request.body as LoginRequest;
      const account = await login(loginIdentifier, password);
      if (!account) {
        loginFailed(request, 'bad_credentials');
        throw new ApiError('INVALID_CREDENTIALS');
      }
      await deleteExpiredSessions();
      // A new session ID, so that one planted before sign-in is worthless.
      await request.session.regenerate();
      request.session.userId = account.user.id;
      request.session.storeId = account.store.id;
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
            JSON.stringify([request.ip, (request.body as LoginRequest).loginIdentifier]),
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
