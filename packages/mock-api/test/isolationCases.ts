import type { RouteId } from '@inventory/contracts';
import type { CallOptions } from './helpers';

export interface ForeignRecords {
  vehicleId: string;
}

export interface IsolationCase {
  route: RouteId;
  /** The request a manager sends, aimed at the other store where the route allows it. */
  request: (own: { token: string }, foreign: ForeignRecords) => CallOptions;
  /** The status that this request must get. */
  status: number;
}

/** One case for every route that needs a session (C-33). */
export const isolationCases: IsolationCase[] = [
  { route: 'me', request: () => ({}), status: 200 },
  { route: 'logout', request: ({ token }) => ({ token }), status: 204 },
  { route: 'config', request: () => ({}), status: 200 },
  { route: 'inventory', request: () => ({}), status: 200 },
  { route: 'facets', request: () => ({}), status: 200 },
  { route: 'dataQuality', request: () => ({}), status: 200 },
  {
    route: 'vehicle',
    request: (_own, { vehicleId }) => ({ params: { id: vehicleId } }),
    status: 404,
  },
  {
    route: 'logAction',
    request: ({ token }, { vehicleId }) => ({
      params: { id: vehicleId },
      body: { actionCode: 'UNDER_REVIEW' },
      token,
    }),
    status: 404,
  },
];
