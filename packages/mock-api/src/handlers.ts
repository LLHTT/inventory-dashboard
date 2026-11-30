import type { HealthStatus } from '@inventory/contracts';
import { HttpResponse, type HttpHandler } from 'msw/http';
import type { ResolverTable } from './context';
import { login, logout, me } from './routes/auth';
import { config } from './routes/config';
import { dataQuality } from './routes/dataQuality';
import { facets, inventory } from './routes/inventory';
import { logAction, vehicle } from './routes/vehicle';

/** One resolver per route of the registry. */
export const resolvers: ResolverTable = {
  health: () => HttpResponse.json<HealthStatus>({ status: 'ok' }),
  login,
  logout,
  me,
  config,
  inventory,
  facets,
  dataQuality,
  vehicle,
  logAction,
};

/** Handlers outside the registry. Must stay empty; the route-table test checks it. */
export const otherHandlers: HttpHandler[] = [];
