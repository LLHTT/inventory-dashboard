import type { PolicyConfig } from '@inventory/contracts';
import fastify, { type FastifyServerOptions, type RouteOptions } from 'fastify';
import { registerActionRoutes, type ActionRouteDependencies } from '../modules/actions';
import { registerAuthRoutes, type AuthRouteDependencies } from '../modules/auth';
import { registerInventoryRoutes, type InventoryRouteDependencies } from '../modules/inventory';
import { registerConfig } from './config';
import { registerHealth } from './health';
import { requireSessions } from './plugins/authentication';
import { answerUnroutable, handleErrors } from './plugins/errors';
import { echoRequestId, requestId } from './plugins/logging';
import { registerSessions, SESSION_COOKIE, type SessionSettings } from './plugins/session';

export interface ServerDependencies {
  ping: () => Promise<void>;
  logger: FastifyServerOptions['logger'];
  policy: PolicyConfig;
  session: SessionSettings;
  auth: Omit<AuthRouteDependencies, 'sessionCookie' | 'secureCookie'>;
  inventory: Omit<InventoryRouteDependencies, 'policy'>;
  actions: Omit<ActionRouteDependencies, 'policy'>;
  /** The address of the proxy whose forwarded client address and protocol are believed. */
  trustedProxy?: string;
  /** Told of every route as it is added, for the route-table check. */
  onRoute?: (route: RouteOptions) => void;
}

export async function buildServer({
  ping,
  logger,
  policy,
  session,
  auth,
  inventory,
  actions,
  onRoute,
  trustedProxy,
}: ServerDependencies) {
  const app = fastify({
    logger,
    genReqId: requestId,
    requestIdHeader: false,
    // The route registry holds only the methods it names, so no implicit HEAD routes.
    exposeHeadRoutes: false,
    trustProxy: trustedProxy ?? false,
    // Far above any request of the app.
    bodyLimit: 64 * 1024,
    frameworkErrors: answerUnroutable,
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
  registerAuthRoutes(app, {
    ...auth,
    sessionCookie: SESSION_COOKIE,
    secureCookie: session.secure,
  });
  registerConfig(app, policy);
  registerInventoryRoutes(app, { ...inventory, policy });
  registerActionRoutes(app, { ...actions, policy });
  return app;
}
