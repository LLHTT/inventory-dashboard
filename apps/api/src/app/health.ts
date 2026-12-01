import type { HealthStatus } from '@inventory/contracts';
import type { FastifyInstance, RouteHandlerMethod } from 'fastify';
import { errorEnvelope } from '../shared/http/apiError';
import { registerRoute } from '../shared/http/route';

/** Needs no session. 503 when the database cannot be reached. */
export function registerHealth(app: FastifyInstance, ping: () => Promise<void>): void {
  const health: RouteHandlerMethod = async (request, reply) => {
    try {
      await ping();
    } catch (error) {
      // The reason goes to the log only: it can name the database's address.
      request.log.error({ err: error }, 'The health check failed.');
      return reply
        .code(503)
        .send(errorEnvelope('INTERNAL', request.id, 'The service is unavailable.'));
    }
    return { status: 'ok' } satisfies HealthStatus;
  };
  registerRoute(app, 'health', health, { config: { sessionless: true } });
}
