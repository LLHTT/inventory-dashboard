import { routes, type PolicyConfig, type RouteDefinition } from '@inventory/contracts';
import { http, type HttpHandler } from 'msw/http';
import type { Clock } from './clock';
import type { MockContext, Seed } from './context';
import { errorResponse, MockError } from './errors';
import { otherHandlers, resolvers } from './handlers';
import { createRecords, StorageError, type KeyValueStore } from './storage';

export interface MockOptions {
  storage: KeyValueStore;
  clock: Clock;
  policy: PolicyConfig;
  seed: Seed;
}

function toResponse(error: unknown) {
  if (error instanceof MockError) return errorResponse(error.code);
  if (error instanceof StorageError) return errorResponse('INTERNAL', error.message);
  console.error('inventory mock:', error);
  return errorResponse('INTERNAL');
}

/** One mock backend: its handlers are built from the route registry. */
export function createMock(options: MockOptions) {
  let policy = options.policy;
  const context: MockContext = {
    clock: options.clock,
    seed: options.seed,
    records: createRecords(options.storage, options.seed.version),
    policy: () => policy,
  };

  const table: Record<string, RouteDefinition> = routes;
  const built = Object.entries(table).flatMap(([id, route]): HttpHandler[] => {
    const resolver = resolvers[id as keyof typeof routes];
    // A route without a resolver stays unhandled, and the route-table test names it.
    if (!resolver) return [];
    const method = route.method.toLowerCase() as Lowercase<RouteDefinition['method']>;
    return [
      http[method](`*/api${route.path}`, async ({ request, params }) => {
        try {
          return await resolver(context, { request, params: params as Record<string, string> });
        } catch (error) {
          return toResponse(error);
        }
      }),
    ];
  });

  return {
    context,
    handlers: [...built, ...otherHandlers],
    setPolicy(next: PolicyConfig) {
      policy = next;
    },
  };
}
