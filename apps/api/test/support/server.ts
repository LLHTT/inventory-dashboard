// A server with nothing behind it, for what needs no database.
import { MemoryStore } from '@fastify/session';
import type { FastifyServerOptions } from 'fastify';
import { buildServer, type ServerDependencies } from '../../src/app/server';
import { loadPolicy } from '../../src/shared/config/policy';

export function fakeDependencies(
  overrides: Partial<ServerDependencies> = {},
): ServerDependencies {
  return {
    ping: () => Promise.resolve(),
    logger: false,
    policy: loadPolicy(),
    session: {
      store: new MemoryStore(),
      secret: 'a-test-secret-of-32-characters-or-more',
      secure: false,
    },
    auth: {
      accounts: {
        findForSignIn: () => Promise.resolve(null),
        inStore: () => ({
          find: () => Promise.resolve(null),
          displayNames: () => Promise.resolve(new Map()),
        }),
      },
      hasher: { hash: () => Promise.resolve('hash'), verify: () => Promise.resolve(false) },
      activity: { record: () => Promise.resolve() },
      deleteExpiredSessions: () => Promise.resolve(),
    },
    inventory: {
      repository: () => ({
        listed: () => Promise.resolve([]),
        withProblems: () => Promise.resolve([]),
        find: () => Promise.resolve(null),
        importExceptions: () => Promise.resolve([]),
        lastSyncedAt: () => Promise.resolve(null),
      }),
      currentActions: { of: () => Promise.resolve(new Map()) },
      activity: { record: () => Promise.resolve() },
      clock: { now: () => new Date('2026-11-27T17:00:00Z') },
    },
    actions: {
      repository: () => ({
        forVehicles: () => Promise.resolve([]),
        findByKey: () => Promise.resolve(null),
        append: () => Promise.resolve(false),
      }),
      vehicles: {
        find: () => Promise.resolve(null),
        ownerForAudit: () => Promise.resolve(null),
      },
      userNames: () => Promise.resolve(new Map()),
      clock: { now: () => new Date('2026-11-27T17:00:00Z') },
    },
    ...overrides,
  };
}

export const fakeServer = (
  overrides?: Partial<ServerDependencies> & { logger?: FastifyServerOptions['logger'] },
) => buildServer(fakeDependencies(overrides));
