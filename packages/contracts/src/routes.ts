import type { ZodType } from 'zod';
import { loginRequestSchema, loginResponseSchema, meSchema } from './auth';
import { configSchema } from './config';
import { dataQualitySchema } from './dataQuality';
import type { ErrorCode } from './errors';
import { healthStatusSchema } from './health';
import { facetsSchema, inventoryPageSchema, inventoryQuerySchema } from './inventory';
import {
  logActionRequestSchema,
  logActionResponseSchema,
  vehicleDetailSchema,
} from './vehicle';

export interface RouteDefinition {
  /** Only GET and POST are allowed; a test enforces it (C-35). */
  readonly method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Relative to /api. */
  readonly path: `/${string}`;
  readonly session: boolean;
  readonly csrf: boolean;
  readonly query?: ZodType;
  readonly body?: ZodType;
  readonly status: 200 | 201 | 204;
  /** Null when the success response has no body. */
  readonly response: ZodType | null;
  /** Besides INTERNAL, which every route can return. */
  readonly errors: readonly ErrorCode[];
}

/** Every route of docs/system-design.md §4. The mock and its tests are built from this. */
export const routes = {
  health: {
    method: 'GET',
    path: '/health',
    session: false,
    csrf: false,
    status: 200,
    response: healthStatusSchema,
    errors: [],
  },
  login: {
    method: 'POST',
    path: '/auth/login',
    session: false,
    csrf: false,
    body: loginRequestSchema,
    status: 200,
    response: loginResponseSchema,
    errors: ['VALIDATION', 'RATE_LIMITED', 'INVALID_CREDENTIALS'],
  },
  logout: {
    method: 'POST',
    path: '/auth/logout',
    session: true,
    csrf: true,
    status: 204,
    response: null,
    errors: ['UNAUTHENTICATED', 'CSRF'],
  },
  me: {
    method: 'GET',
    path: '/auth/me',
    session: true,
    csrf: false,
    status: 200,
    response: meSchema,
    errors: ['UNAUTHENTICATED'],
  },
  config: {
    method: 'GET',
    path: '/config',
    session: true,
    csrf: false,
    status: 200,
    response: configSchema,
    errors: ['UNAUTHENTICATED'],
  },
  inventory: {
    method: 'GET',
    path: '/inventory',
    session: true,
    csrf: false,
    query: inventoryQuerySchema,
    status: 200,
    response: inventoryPageSchema,
    errors: ['UNAUTHENTICATED', 'VALIDATION'],
  },
  facets: {
    method: 'GET',
    path: '/inventory/facets',
    session: true,
    csrf: false,
    status: 200,
    response: facetsSchema,
    errors: ['UNAUTHENTICATED'],
  },
  dataQuality: {
    method: 'GET',
    path: '/data-quality',
    session: true,
    csrf: false,
    status: 200,
    response: dataQualitySchema,
    errors: ['UNAUTHENTICATED'],
  },
  vehicle: {
    method: 'GET',
    path: '/vehicles/:id',
    session: true,
    csrf: false,
    status: 200,
    response: vehicleDetailSchema,
    errors: ['UNAUTHENTICATED', 'NOT_FOUND'],
  },
  logAction: {
    method: 'POST',
    path: '/vehicles/:id/actions',
    session: true,
    csrf: true,
    body: logActionRequestSchema,
    status: 201,
    response: logActionResponseSchema,
    errors: [
      'UNAUTHENTICATED',
      'CSRF',
      'VALIDATION',
      'INVALID_ACTION_CODE',
      'NOT_FOUND',
      'VEHICLE_NOT_AGING',
      'IDEMPOTENCY_CONFLICT',
    ],
  },
} satisfies Record<string, RouteDefinition>;

export type RouteId = keyof typeof routes;
