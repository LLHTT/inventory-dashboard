// Every route is built from the contract registry: method, path, session and input have one
// definition.
import { routes, type RouteDefinition, type RouteId } from '@inventory/contracts';
import type { FastifyInstance, RouteOptions, RouteHandlerMethod } from 'fastify';
import type { ZodType } from 'zod';
import { ApiError } from './apiError';
import './types';

function parse(schema: ZodType, input: unknown): unknown {
  const result = schema.safeParse(input);
  if (!result.success) throw new ApiError('VALIDATION');
  return result.data;
}

export function registerRoute(
  app: FastifyInstance,
  id: RouteId,
  handler: RouteHandlerMethod,
  options: Pick<RouteOptions, 'config'> = {},
): void {
  const route: RouteDefinition = routes[id];
  app.route({
    method: route.method,
    url: `/api${route.path}`,
    config: { ...options.config, public: !route.session },
    // After the session and token checks, which come first (plan §5).
    preValidation: async (request) => {
      if (route.body) request.body = parse(route.body, request.body);
      if (route.query) {
        // A repeated parameter arrives as a list, which no schema accepts.
        request.query = parse(route.query, { ...(request.query as object) });
      }
    },
    handler,
  });
}
