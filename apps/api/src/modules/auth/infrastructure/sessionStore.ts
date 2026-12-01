// The session store of @fastify/session on the `session` table (ADR-0002).
import { and, eq, gt, lte, sql } from 'drizzle-orm';
import type { SessionStore } from '@fastify/session';
import type { Session } from 'fastify';
import type { Clock } from '../../../shared/clock';
import type { Database } from '../../../shared/db/connection';
import { session } from '../../../shared/db/schema/auth';

type Callback = (error?: unknown) => void;

/** The plugin changes this number when it replaces a session, as at sign-in. */
const generation = sql<string>`coalesce(${session.sess}->'__fastifySessionMetadata'->>'generation', ${session.sid})`;

export interface DatabaseSessionStore extends SessionStore {
  deleteExpired(): Promise<void>;
}

export function databaseSessionStore(db: Database, clock: Clock): DatabaseSessionStore {
  const record = (data: Session) => {
    const expires = data.cookie.expires;
    if (!expires) throw new Error('A session needs an expiry.');
    return { sess: JSON.parse(JSON.stringify(data)) as object, expiresAt: new Date(expires) };
  };
  /** Runs the work and reports its end the way the plugin expects. */
  const settle = (work: () => Promise<unknown>, callback: Callback) => {
    work().then(
      () => callback(),
      (error: unknown) => callback(error),
    );
  };

  return {
    get(sid, callback) {
      db.select({ sess: session.sess })
        .from(session)
        .where(and(eq(session.sid, sid), gt(session.expiresAt, clock.now())))
        .then(
          ([row]) => callback(null, (row?.sess as Session | undefined) ?? null),
          (error: unknown) => callback(error as Error),
        );
    },
    set(sid, data, callback) {
      settle(async () => {
        const values = record(data);
        await db
          .insert(session)
          .values({ sid, ...values })
          .onConflictDoUpdate({ target: session.sid, set: values });
      }, callback);
    },
    // Fails for a session that was signed out or replaced meanwhile, so that a late
    // answer cannot bring it back.
    compareAndSet(sid, expected, data, callback) {
      settle(async () => {
        const updated = await db
          .update(session)
          .set(record(data))
          .where(and(eq(session.sid, sid), eq(generation, expected)))
          .returning({ sid: session.sid });
        if (updated.length === 0) {
          throw Object.assign(new Error('The session does not exist or has changed.'), {
            code: 'ENOENT',
          });
        }
      }, callback);
    },
    destroy(sid, callback) {
      settle(() => db.delete(session).where(eq(session.sid, sid)), callback);
    },
    async deleteExpired() {
      await db.delete(session).where(lte(session.expiresAt, clock.now()));
    },
  };
}
