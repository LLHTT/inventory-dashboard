// docs/system-design.md §9: request IDs, security events and no secret in any log line.
import { errorEnvelopeSchema } from '@inventory/contracts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { A, PASSWORD, SECRET, startApi, type TestApi } from './support/api';
import { openTestDatabase, type TestDatabase } from './support/database';
import { seedHarness } from './support/seed';

let db: TestDatabase;
let api: TestApi;

beforeAll(async () => {
  db = await openTestDatabase();
  await db.empty();
  const seed = seedHarness(db.url);
  await seed.load();
  await seed.close();
});
beforeEach(async () => {
  await db.pool.query('truncate session');
  api = await startApi(db);
});
afterEach(() => api.close());
afterAll(() => db.close());

/** Every secret of one sign-in, including the session ID behind the cookie. */
async function secretsOf(session: { cookie: string; token: string }) {
  const { rows } = await db.pool.query<{ sid: string; sess: Record<string, unknown> }>(
    'select sid, sess from session',
  );
  const stored = rows.flatMap((row) => [
    row.sid,
    String((row.sess.__fastifySessionMetadata as { generation: string }).generation),
    String(row.sess._csrf),
  ]);
  const { rows: users } = await db.pool.query<{ credential: string }>(
    'select credential from "user"',
  );
  return [
    PASSWORD,
    'wrong-secret-password',
    SECRET,
    session.cookie,
    session.token,
    ...stored,
    ...users.map((user) => user.credential),
  ];
}

const events = (name: string) => api.logLines().filter((line) => line.event === name);

describe('logs', () => {
  it('hold no password, cookie, session ID or token', async () => {
    await api.login(A, 'wrong-secret-password');
    const session = await api.signIn(A);
    const secrets = await secretsOf(session);
    const cookies = { sid: session.cookie };
    await api.app.inject({ url: '/api/config', cookies });
    await api.app.inject({ method: 'POST', url: '/api/auth/logout', cookies });
    await api.app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      cookies,
      headers: { 'x-csrf-token': session.token },
    });
    await api.app.inject({ url: '/api/auth/me', cookies });

    expect(secrets.every((secret) => secret.length > 8)).toBe(true);
    for (const secret of secrets) expect(api.logs()).not.toContain(secret);
  });

  it('hold no secret when the database fails, and the answer no detail', async () => {
    const session = await api.signIn(A);
    const secrets = await secretsOf(session);
    // Every query from here on fails, with the session ID among its values.
    await api.connection.close();

    const response = await api.app.inject({
      url: '/api/auth/me',
      cookies: { sid: session.cookie },
    });
    const failedLogin = await api.login(A, 'wrong-secret-password');

    for (const answer of [response, failedLogin]) {
      expect(answer.statusCode).toBe(500);
      expect(errorEnvelopeSchema.parse(answer.json()).error.message).toBe(
        'Something went wrong.',
      );
      expect(answer.body).not.toMatch(/pool|query|select/i);
    }
    expect(api.logs()).toMatch(/pool/);
    for (const secret of secrets) expect(api.logs()).not.toContain(secret);
  });

  it('answers a failed session write in the shared form, without the statement', async () => {
    const session = await api.signIn(A);
    const secrets = await secretsOf(session);
    await db.pool.query(
      `create function refuse_write() returns trigger language plpgsql as
         $$ begin raise exception 'the disk is full'; end $$;
       create trigger refuse_write before update on session
         for each row execute function refuse_write()`,
    );
    try {
      const response = await api.app.inject({
        url: '/api/config',
        cookies: { sid: session.cookie },
      });

      expect(response.statusCode).toBe(500);
      expect(errorEnvelopeSchema.parse(response.json()).error.code).toBe('INTERNAL');
      // A refusal keeps its own answer, although the session cannot be saved after it.
      const refused = await api.app.inject({
        method: 'POST',
        url: '/api/auth/logout',
        cookies: { sid: session.cookie },
      });
      expect(refused.statusCode).toBe(403);
      expect(errorEnvelopeSchema.parse(refused.json()).error.code).toBe('CSRF');
      expect(response.body).not.toMatch(/query|update|disk/i);
      expect(api.logs()).toContain('the disk is full');
      for (const secret of secrets) expect(api.logs()).not.toContain(secret);
    } finally {
      await db.pool.query('drop function refuse_write cascade');
    }
  });

  it('answers health from the database alone, also with a session cookie', async () => {
    const session = await api.signIn(A);
    await api.connection.close();

    const response = await api.app.inject({
      url: '/api/health',
      cookies: { sid: session.cookie },
    });

    // The ping of this test answers; the session store, which would fail, is not asked.
    expect(response.statusCode).toBe(200);
    expect(response.cookies).toEqual([]);
  });

  it('name a refused sign-in, with the sign-in name and address', async () => {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      await api.login(A, 'wrong-secret-password');
    }

    const refused = events('auth.login_failed');
    expect(refused).toHaveLength(6);
    expect(refused[0]).toMatchObject({
      reason: 'bad_credentials',
      loginIdentifier: A,
      ip: '127.0.0.1',
    });
    expect(refused.at(-1)).toMatchObject({ reason: 'rate_limited', loginIdentifier: A });
  });

  it('name a refused call without a session', async () => {
    await api.app.inject({ url: '/api/config' });

    expect(events('auth.unauthenticated')).toEqual([
      expect.objectContaining({ method: 'GET', route: '/api/config' }),
    ]);
  });

  it('name the user and store of each answer after sign-in', async () => {
    const session = await api.signIn(A);

    await api.app.inject({
      url: '/api/config',
      cookies: { sid: session.cookie },
      headers: { 'x-request-id': 'follow-this' },
    });

    expect(api.logLines().filter((line) => line.reqId === 'follow-this').at(-1)).toMatchObject({
      userId: session.user.id,
      storeId: session.store.id,
      res: { statusCode: 200 },
    });
  });
});

describe('request IDs', () => {
  it('takes over a plain ID and returns it in the header and the error', async () => {
    const response = await api.app.inject({
      url: '/api/config',
      headers: { 'x-request-id': 'abc-123' },
    });

    expect(response.headers['x-request-id']).toBe('abc-123');
    expect(response.json()).toMatchObject({ error: { requestId: 'abc-123' } });
  });

  it.each(['a b', '"quoted"', 'x'.repeat(200), ''])('replaces the ID %j', async (given) => {
    const response = await api.app.inject({
      url: '/api/nothing',
      headers: { 'x-request-id': given },
    });

    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    expect(response.json()).toMatchObject({
      error: { requestId: response.headers['x-request-id'] },
    });
  });
});
