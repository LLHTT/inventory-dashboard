import {
  routes,
  type PolicyConfig,
  type RouteDefinition,
  type RouteId,
} from '@inventory/contracts';
import { http, type HttpHandler } from 'msw/http';
import { listActions } from './actionLog';
import type { Clock } from './clock';
import type { MockContext, Seed } from './context';
import { createControls } from './controls';
import { errorResponse, MockError } from './errors';
import { otherHandlers, resolvers } from './handlers';
import { loadSeed, type LoadedSeed } from './seed/load';
import { guard } from './session';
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
  let loaded: LoadedSeed | undefined;
  const records = createRecords(options.storage, options.seed.version);
  const context: MockContext = {
    clock: options.clock,
    seed: options.seed,
    records,
    policy: () => policy,
    loaded: () => (loaded ??= loadSeed(options.seed, policy)),
    actionLog: () => listActions(records),
  };
  // A seed that cannot be loaded stops the mock at start.
  context.loaded();
  const controls = createControls(records);

  const table: Record<string, RouteDefinition> = routes;
  const built = Object.entries(table).flatMap(([id, route]): HttpHandler[] => {
    const resolver = resolvers[id as keyof typeof routes];
    // A route without a resolver stays unhandled, and the route-table test names it.
    if (!resolver) return [];
    const method = route.method.toLowerCase() as Lowercase<RouteDefinition['method']>;
    return [
      http[method](`*/api${route.path}`, async ({ request, params }) => {
        // A forced delay or error comes first, so nothing is read or written.
        const forced = controls.forRoute(id as RouteId);
        if (forced.delay) await new Promise((resolve) => setTimeout(resolve, forced.delay));
        if (forced.fail) return errorResponse(forced.fail);
        try {
          const session = guard(context, route, request);
          return await resolver(context, {
            request,
            params: params as Record<string, string>,
            session,
          });
        } catch (error) {
          return toResponse(error);
        }
      }),
    ];
  });

  return {
    context,
    controls,
    handlers: [...built, ...otherHandlers],
    setPolicy(next: PolicyConfig) {
      policy = next;
      loaded = undefined;
    },
  };
}
