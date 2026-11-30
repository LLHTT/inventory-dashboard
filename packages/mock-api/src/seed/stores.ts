// Invented stores and accounts. Nothing here describes a real business or person.
import type { SeedStore, SeedSyncRun, SeedUser } from '../context';

export const SEED_VERSION = '1';
/** The store date of both stores at the seed instant. */
export const SEED_DATE = '2026-11-27';

export const storeA: SeedStore = {
  id: '10000000-0000-4000-8000-000000000001',
  code: 'north',
  name: 'Northside Motors',
  timezone: 'America/New_York',
};

export const storeB: SeedStore = {
  id: '10000000-0000-4000-8000-000000000002',
  code: 'harbor',
  name: 'Harbor Auto',
  timezone: 'America/Los_Angeles',
};

// SHA-256 of the shared demo password in the README. It protects nothing.
const DEMO_DIGEST = '41bd876b085d6031cb0e04de35b88d77f83a4ba39f879fee40805ac19e356023';

export const managerA: SeedUser = {
  id: '40000000-0000-4000-8000-000000000001',
  storeId: storeA.id,
  loginIdentifier: 'manager.a',
  passwordDigest: DEMO_DIGEST,
  displayName: 'Alex Morgan',
  createdAt: '2026-11-01T12:00:00.000Z',
};

export const managerB: SeedUser = {
  id: '40000000-0000-4000-8000-000000000002',
  storeId: storeB.id,
  loginIdentifier: 'manager.b',
  passwordDigest: DEMO_DIGEST,
  displayName: 'Sam Rivera',
  createdAt: '2026-11-01T12:00:00.000Z',
};

export const syncRuns: SeedSyncRun[] = [
  {
    id: '50000000-0000-4000-8000-000000000001',
    storeId: storeA.id,
    finishedAt: '2026-11-27T17:00:00.000Z',
  },
  {
    id: '50000000-0000-4000-8000-000000000002',
    storeId: storeB.id,
    finishedAt: '2026-11-27T17:00:00.000Z',
  },
];
