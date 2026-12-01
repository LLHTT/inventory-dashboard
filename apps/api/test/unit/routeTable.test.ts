// C-56: no route opens by accident, and none escapes the isolation tests. Needs no database.
import { errorEnvelopeSchema, routes, type RouteDefinition } from '@inventory/contracts';
import type { RouteOptions } from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { isolationCases } from '../integration/isolationCases';
import { fakeDependencies } from '../support/server';
import { buildServer } from '../../src/app/server';

/** The only routes that answer without a session (system design §5). */
const OPEN = ['GET /api/health', 'POST /api/auth/login'];

const contracted = new Map(
  Object.entries(routes as Record<string, RouteDefinition>).map(([id, route]) => [
    `${route.method} /api${route.path}`,
    id,
  ]),
);

const registered: { signature: string; method: string; url: string; open: boolean }[] = [];
const dependencies = fakeDependencies({
  onRoute: (route: RouteOptions) => {
    for (const method of [route.method].flat()) {
      registered.push({
        signature: `${method} ${route.url}`,
        method,
        url: route.url,
        open: route.config?.public === true,
      });
    }
  },
});
const record = vi.spyOn(dependencies.auth.activity, 'record');
const save = vi.spyOn(dependencies.session.store, 'set');
let app: Awaited<ReturnType<typeof buildServer>>;

beforeAll(async () => {
  app = await buildServer(dependencies);
  await app.ready();
});
afterAll(() => app.close());

describe('route table', () => {
  it('C-56: serves only routes of the contract registry', () => {
    const problems = registered
      .filter((route) => !contracted.has(route.signature))
      .map((route) => `C-56: ${route.signature} is not in the route registry`);

    expect(problems).toEqual([]);
    expect(registered.length).toBeGreaterThanOrEqual(OPEN.length);
  });

  it('C-56: leaves open only sign-in and health', () => {
    const problems = registered
      .filter((route) => route.open && !OPEN.includes(route.signature))
      .map((route) => `C-56: ${route.signature} is open without a session`);

    expect(problems).toEqual([]);
  });

  it('C-56: has an isolation case for every protected route', () => {
    const covered = new Set<string>(isolationCases.map((entry) => entry.route));
    const problems = registered
      .filter((route) => !route.open)
      .map((route) => contracted.get(route.signature) ?? route.signature)
      .filter((id) => !covered.has(id))
      .map((id) => `C-56: no isolation case for the route ${id}`);

    expect(problems).toEqual([]);
  });

  it('answers every other route with 401 and writes nothing, without a session', async () => {
    const closed = registered.filter((route) => !OPEN.includes(route.signature));
    expect(closed.length).toBeGreaterThan(0);

    for (const { signature, method, url } of closed) {
      const response = await app.inject({
        method: method as 'GET' | 'POST',
        url: url.replaceAll(/:\w+/g, 'any'),
      });

      expect({ signature, status: response.statusCode }).toEqual({ signature, status: 401 });
      expect(errorEnvelopeSchema.parse(response.json()).error.code).toBe('UNAUTHENTICATED');
    }
    expect(record).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });
});
