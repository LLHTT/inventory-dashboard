import type { HealthStatus } from '@inventory/contracts';
import { HttpResponse, type HttpHandler } from 'msw/http';
import type { ResolverTable } from './context';

/** One resolver per route of the registry. */
export const resolvers: ResolverTable = {
  health: () => HttpResponse.json<HealthStatus>({ status: 'ok' }),
};

/** Handlers outside the registry. Must stay empty; the route-table test checks it. */
export const otherHandlers: HttpHandler[] = [];
