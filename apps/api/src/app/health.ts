import { routes, type ErrorEnvelope, type HealthStatus } from '@inventory/contracts';
import type { FastifyInstance } from 'fastify';

/** Needs no session. 503 when the database cannot be reached. */
export function registerHealth(app: FastifyInstance, ping: () => Promise<void>): void {
  app.get(`/api${routes.health.path}`, async (request, reply) => {
    try {
      await ping();
    } catch (error) {
      // The reason goes to the log only: it can name the database's address.
      request.log.error({ err: error }, 'The health check failed.');
      const body: ErrorEnvelope = {
        error: { code: 'INTERNAL', message: 'The service is unavailable.', requestId: request.id },
      };
      return reply.code(503).send(body);
    }
    return { status: 'ok' } satisfies HealthStatus;
  });
}
