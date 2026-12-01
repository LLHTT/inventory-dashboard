import type { RouteObject } from 'react-router';
import { DashboardPage } from './DashboardPage';
import { Gallery } from './gallery/Gallery';
import { LoginRoute } from './LoginRoute';
import { NotFoundPage } from './NotFoundPage';
import { RequireAuth } from './RequireAuth';
import { VehiclePage } from './VehiclePage';

/**
 * Every screen. A screen that shows store data goes under RequireAuth; a test opens each
 * one without a session and allows only the two public addresses (C-39).
 */
export const routeTable: RouteObject[] = [
  { path: '/login', element: <LoginRoute /> },
  { path: '/design-system', element: <Gallery /> },
  {
    element: <RequireAuth />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/vehicles/:id', element: <VehiclePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
