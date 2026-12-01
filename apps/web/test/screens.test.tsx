import { screen, waitFor } from '@testing-library/react';
import type { RouteObject } from 'react-router';
import { describe, expect, it } from 'vitest';
import { routeTable } from '../src/app/routes';
import { open, recordRequests } from './helpers';

/** The only screens that open without a session. Neither shows store data. */
const PUBLIC = ['/login', '/design-system'];

/** The full path of every screen, nested and index routes included. */
const paths = (routes: RouteObject[], parent = ''): string[] =>
  routes.flatMap((route) => {
    const path =
      route.path === undefined
        ? parent
        : route.path.startsWith('/')
          ? route.path
          : `${parent.replace(/\/$/, '')}/${route.path}`;
    const isScreen = route.index === true || (route.path !== undefined && !route.children);
    return [...(isScreen ? [path || '/'] : []), ...paths(route.children ?? [], path)];
  });

// Every protected screen is listed by the route table itself (FR-026).
const guarded = paths(routeTable).filter((path) => !PUBLIC.includes(path));

describe('screen isolation (against the mock)', () => {
  it('reads the full path of a nested or index screen', () => {
    const nested = [{ path: '/vehicles', children: [{ index: true }, { path: ':id' }] }];

    expect(paths(nested)).toEqual(['/vehicles', '/vehicles/:id']);
  });

  it('has the dashboard among the screens it opens', () => {
    expect(guarded).toContain('/');
  });

  it.each(guarded)('AC-22: sends %s to sign-in without a session (simulated)', async (path) => {
    const requests = recordRequests();
    // A parameter or catch-all stands for any value.
    open(path.replace('*', 'no-such-screen').replace(/:[^/]+/g, 'any'));

    await waitFor(() =>
      expect(window.location.pathname, `C-39: ${path} opens without a session`).toBe('/login'),
    );
    await screen.findByLabelText('Sign-in name');
    expect(requests.filter((request) => !request.includes('/auth/'))).toEqual([]);
  });
});
