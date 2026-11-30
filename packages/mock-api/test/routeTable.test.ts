import { routes, type RouteDefinition } from '@inventory/contracts';
import { describe, expect, it } from 'vitest';
import { server } from '../src/node';
import { errorCode, useMock } from './helpers';
import { isolationCases } from './isolationCases';

const table = Object.entries(routes as Record<string, RouteDefinition>);
const protectedRoutes = table.filter(([, route]) => route.session);
const signature = (method: string, path: string) => `${method} /api${path}`;

describe('route table', () => {
  const mock = useMock();

  it('C-33: every route that needs a session has an isolation case', () => {
    const covered = new Set<string>(isolationCases.map((entry) => entry.route));
    const missing = protectedRoutes
      .filter(([id]) => !covered.has(id))
      .map(([id]) => `C-33: no isolation case for the route ${id}`);

    expect(missing).toEqual([]);
  });

  it.each(protectedRoutes)('C-33: %s returns no data without a session', async (id) => {
    const response = await mock.call(id, { params: { id: 'any' } });

    expect(response.status).toBe(401);
    expect(errorCode(response.body)).toBe('UNAUTHENTICATED');
    expect(mock.snapshot()).toEqual({});
  });

  it('C-34: the mock handles exactly the routes of the registry', () => {
    const handled = server.listHandlers().map((handler) => {
      const { info } = handler as unknown as { info: { method: string; path: string } };
      return `${info.method} ${info.path.replace(/^\*/, '')}`;
    });
    const contracted = table.map(([, route]) => signature(route.method, route.path));

    expect([
      ...contracted
        .filter((entry) => !handled.includes(entry))
        .map((entry) => `C-34: no handler for ${entry}`),
      ...handled
        .filter((entry) => !contracted.includes(entry))
        .map((entry) => `C-34: a handler without a route: ${entry}`),
    ]).toEqual([]);
  });

  it('has the ten routes of the system design', () => {
    const signatures = table.map(([, route]) => signature(route.method, route.path));

    expect(signatures).toEqual(
      expect.arrayContaining([
        'POST /api/auth/login',
        'POST /api/auth/logout',
        'GET /api/auth/me',
        'GET /api/config',
        'GET /api/inventory',
        'GET /api/inventory/facets',
        'GET /api/data-quality',
        'GET /api/vehicles/:id',
        'POST /api/vehicles/:id/actions',
        'GET /api/health',
      ]),
    );
    expect(signatures).toHaveLength(10);
  });

  it('C-35: no route updates or deletes', () => {
    const writes = ['login', 'logout', 'logAction'];
    const problems = table
      .filter(([id, route]) =>
        route.method === 'GET' ? false : route.method !== 'POST' || !writes.includes(id),
      )
      .map(([, route]) => `C-35: ${signature(route.method, route.path)} is not an allowed write`);

    expect(problems).toEqual([]);
  });

  it('C-35: only sign-in and health work without a session', () => {
    const open = table.filter(([, route]) => !route.session).map(([id]) => id);

    expect(open.sort()).toEqual(['health', 'login']);
  });
});
