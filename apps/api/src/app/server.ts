import fastify, { type FastifyServerOptions } from 'fastify';
import { registerHealth } from './health';

export interface ServerDependencies {
  ping: () => Promise<void>;
  logger: FastifyServerOptions['logger'];
}

export function buildServer({ ping, logger }: ServerDependencies) {
  // The route registry holds only the methods it names, so no implicit HEAD routes.
  const app = fastify({ logger, exposeHeadRoutes: false });
  registerHealth(app, ping);
  return app;
}
