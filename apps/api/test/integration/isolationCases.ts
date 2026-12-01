// One request for every route that needs a session. A new protected route joins this list;
// the route-table check names a route that is missing.
import type { RouteId } from '@inventory/contracts';

export interface IsolationCase {
  route: RouteId;
  method: 'GET' | 'POST';
  /** `:id` stands for a vehicle. */
  url: string;
  body?: object;
  /** The answer to a signed-in manager. */
  status: number;
}

export const isolationCases: IsolationCase[] = [
  { route: 'logout', method: 'POST', url: '/api/auth/logout', status: 204 },
  { route: 'me', method: 'GET', url: '/api/auth/me', status: 200 },
  { route: 'config', method: 'GET', url: '/api/config', status: 200 },
  { route: 'inventory', method: 'GET', url: '/api/inventory', status: 200 },
  { route: 'facets', method: 'GET', url: '/api/inventory/facets', status: 200 },
  { route: 'dataQuality', method: 'GET', url: '/api/data-quality', status: 200 },
  { route: 'vehicle', method: 'GET', url: '/api/vehicles/:id', status: 200 },
  {
    route: 'logAction',
    method: 'POST',
    url: '/api/vehicles/:id/actions',
    body: { actionCode: 'UNDER_REVIEW' },
    status: 201,
  },
];
