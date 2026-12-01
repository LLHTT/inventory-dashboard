import type { PolicyConfig } from '@inventory/contracts';
import fastify, { type FastifyServerOptions, type RouteOptions } from 'fastify';
import { registerAuthRoutes, type AuthRouteDependencies } from '../modules/auth';
import { registerConfig } from './config';
import { registerHealth } from './health';
import { requireSessions } from './plugins/authentication';
import { handleErrors } from './plugins/errors';
import { echoRequestId, requestId } from './plugins/logging';
import { registerSessions, SESSION_COOKIE, type SessionSettings } from './plugins/session';

export interface ServerDependencies {
  ping: () => Promise<void>;
  logger: FastifyServerOptions['logger'];
  policy: PolicyConfig;
  session: SessionSettings;
  auth: Omit<AuthRouteDependencies, 'sessionCookie'>;
  /** Told of every route as it is added, for the route-table check. */
  onRoute?: (route: RouteOptions) => void;
}

export async function buildServer({
  ping,
  logger,
  policy,
  session,
  auth,
  onRoute,
}: ServerDependencies) {
  const app = fastify({
    logger,
    genReqId: requestId,
    requestIdHeader: false,
    // The route registry holds only the methods it names, so no implicit HEAD routes.
    exposeHeadRoutes: false,
  });
  if (onRoute) app.addHook('onRoute', onRoute);
  // The API accepts JSON only.
  app.removeContentTypeParser('text/plain');
  echoRequestId(app);
  handleErrors(app);
  // Before any route: these watch the routes as they are added.
  await registerSessions(app, session);
  requireSessions(app, auth.accounts);

  registerHealth(app, ping);
  registerAuthRoutes(app, { ...auth, sessionCookie: SESSION_COOKIE });
  registerConfig(app, policy);
  return app;
}
