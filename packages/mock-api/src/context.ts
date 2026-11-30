import type { PolicyConfig, RouteId } from '@inventory/contracts';
import type { Clock } from './clock';
import type { ActionEvent, LoadedSeed } from './seed/load';
import type { Session } from './session';
import type { Records } from './storage';

export interface SeedStore {
  id: string;
  /** Named by each raw row of the store. */
  code: string;
  name: string;
  timezone: string;
}

export interface SeedUser {
  id: string;
  storeId: string;
  loginIdentifier: string;
  /** SHA-256 of a synthetic demo password. */
  passwordDigest: string;
  displayName: string;
  createdAt: string;
}

export interface SeedSyncRun {
  id: string;
  storeId: string;
  finishedAt: string;
}

export interface SeedAction {
  id: string;
  storeId: string;
  /** Resolved to the vehicle ID when the rows are loaded. */
  stockNumber: string;
  userId: string;
  actionCode: string;
  note: string | null;
  createdAt: string;
  inStockSinceAtEvent: string;
  daysInStockAtEvent: number;
  thresholdAtEvent: number;
}

export interface Seed {
  version: string;
  synthetic: true;
  stores: SeedStore[];
  users: SeedUser[];
  syncRuns: SeedSyncRun[];
  /** CSV lines per store ID. */
  rows: Record<string, string[]>;
  actions: SeedAction[];
}

export interface MockContext {
  readonly clock: Clock;
  readonly records: Records;
  readonly seed: Seed;
  /** The current policy; tests may replace it. */
  policy(): PolicyConfig;
  /** The seed as loaded under the current policy. */
  loaded(): LoadedSeed;
  /** The actions logged in this browser. */
  actionLog(): ActionEvent[];
}

export interface ResolverInput {
  request: Request;
  params: Record<string, string>;
  /** Present on every route that needs a session. */
  session: Session | null;
}

export type Resolver = (context: MockContext, input: ResolverInput) => Response | Promise<Response>;

export type ResolverTable = Partial<Record<RouteId, Resolver>>;
