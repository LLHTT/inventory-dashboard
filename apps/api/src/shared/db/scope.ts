// The base of every store-scoped query (ADR-0003).
import { and, eq, type AnyColumn, type SQL } from 'drizzle-orm';
import type { StoreScope } from '../storeScope';

/** The condition of a query: the own store, and whatever else is asked. */
export const inScope = (scope: StoreScope, storeColumn: AnyColumn, ...conditions: SQL[]) =>
  and(eq(storeColumn, scope.storeId), ...conditions);
