import type { ZodType } from 'zod';
import type { ErrorCode } from './errors';
import { healthStatusSchema } from './health';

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
} satisfies Record<string, RouteDefinition>;

export type RouteId = keyof typeof routes;
