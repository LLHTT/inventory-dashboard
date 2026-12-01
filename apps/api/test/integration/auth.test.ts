import { configSchema, errorEnvelopeSchema, loginResponseSchema } from '@inventory/contracts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPolicy } from '../../src/shared/config/policy';
import { A, B, PASSWORD, startApi, type TestApi } from './support/api';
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
  await db.pool.query('truncate session, activity_event');
  api = await startApi(db);
});
afterEach(async () => {
  vi.useRealTimers();
  await api.close();
});
afterAll(() => db.close());

const rows = async (query: string) => (await db.pool.query(query)).rows;
const me = (cookie: string) => api.app.inject({ url: '/api/auth/me', cookies: { sid: cookie } });
const codeOf = (response: { json: () => unknown }) =>
  errorEnvelopeSchema.parse(response.json()).error.code;
const sidCookie = (response: Awaited<ReturnType<TestApi['login']>>) =>
  response.cookies.find((cookie) => cookie.name === 'sid');
const later = (milliseconds: number) => vi.setSystemTime(Date.now() + milliseconds);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

describe('signing in', () => {
  it('names the user and store, and sets a cookie that scripts cannot read', async () => {
    const response = await api.login(A);

    expect(response.statusCode).toBe(200);
    expect(loginResponseSchema.parse(response.json())).toMatchObject({
      user: { loginIdentifier: A, displayName: 'Alex Morgan' },
      store: { name: 'Northside Motors', timezone: 'America/New_York' },
    });
    expect(sidCookie(response)).toMatchObject({ httpOnly: true, sameSite: 'Lax', path: '/' });
    expect(response.body).not.toMatch(/scrypt|password/i);
  });

  it('records a login activity of the user and store', async () => {
    const { user, store } = await api.signIn(B);

    expect(await rows('select type, user_id, store_id from activity_event')).toEqual([
      { type: 'login', user_id: user.id, store_id: store.id },
    ]);
  });

  it('gives an unknown name and a wrong password the same answer', async () => {
    const unknown = await api.login('nobody');
    const wrong = await api.login(A, 'wrong');

    for (const response of [unknown, wrong]) {
      expect(response.statusCode).toBe(401);
      expect(codeOf(response)).toBe('INVALID_CREDENTIALS');
      expect(sidCookie(response)).toBeUndefined();
    }
    const body = (response: typeof wrong) =>
      response.body.replace(/"requestId":"[^"]+"/, '');
    expect(body(unknown)).toBe(body(wrong));
    expect(await rows('select * from session')).toEqual([]);
    expect(await rows('select * from activity_event')).toEqual([]);
  });

  it('keeps no session when the activity cannot be recorded', async () => {
    await api.close();
    api = await startApi(db, (dependencies) => ({
      ...dependencies,
      auth: {
        ...dependencies.auth,
        activity: { record: () => Promise.reject(new Error('The disk is full.')) },
      },
    }));

    const response = await api.login(A);

    expect(response.statusCode).toBe(500);
    expect(codeOf(response)).toBe('INTERNAL');
    expect(response.body).not.toContain('disk');
    expect(sidCookie(response)).toBeUndefined();
    expect(await rows('select * from session')).toEqual([]);
  });

  it('leaves the session a browser had when a new sign-in fails', async () => {
    const first = await api.signIn(A);
    await api.close();
    api = await startApi(db, (dependencies) => ({
      ...dependencies,
      auth: {
        ...dependencies.auth,
        activity: { record: () => Promise.reject(new Error('The disk is full.')) },
      },
    }));

    const failed = await api.login(B, PASSWORD, first.cookie);

    expect(failed.statusCode).toBe(500);
    expect((await me(first.cookie)).statusCode).toBe(200);
    expect(await rows('select * from session')).toHaveLength(1);
  });

  it('replaces the session and its ID when a signed-in browser signs in', async () => {
    const first = await api.signIn(A);

    const again = await api.login(B, PASSWORD, first.cookie);
    const second = sidCookie(again)?.value ?? '';

    expect(second).not.toBe(first.cookie);
    expect((await me(first.cookie)).statusCode).toBe(401);
    expect((await me(second)).json()).toMatchObject({ user: { loginIdentifier: B } });
    expect(await rows('select * from session')).toHaveLength(1);
  });

  it('marks the cookie for HTTPS only when it is configured so', async () => {
    expect(sidCookie(await api.login(B))?.secure).toBeFalsy();
    await api.close();
    api = await startApi(db, (dependencies) => ({
      ...dependencies,
      session: { ...dependencies.session, secure: true },
    }));

    const proxied = await api.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { loginIdentifier: A, password: PASSWORD },
      headers: { 'x-forwarded-proto': 'https' },
    });

    expect(sidCookie(proxied)).toMatchObject({ secure: true, httpOnly: true });
    const next = await api.app.inject({
      url: '/api/auth/me',
      cookies: { sid: sidCookie(proxied)?.value ?? '' },
      headers: { 'x-forwarded-proto': 'https' },
    });
    expect(next.statusCode).toBe(200);
  });

  it('fails, and records nothing, when the cookie it needs could not be sent', async () => {
    await api.close();
    api = await startApi(db, (dependencies) => ({
      ...dependencies,
      session: { ...dependencies.session, secure: true },
      trustedProxy: undefined,
    }));

    const response = await api.login(A);

    expect(response.statusCode).toBe(500);
    expect(await rows('select * from activity_event')).toEqual([]);
    expect(await rows('select * from session')).toEqual([]);
    expect(api.logs()).toContain('COOKIE_SECURE');
  });

  it('trusts the forwarded address only of the configured proxy', async () => {
    const from = (remoteAddress: string) =>
      api.app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: { loginIdentifier: A, password: 'wrong' },
        headers: { 'x-forwarded-for': '203.0.113.7' },
        remoteAddress,
      });

    await from('127.0.0.1');
    await from('10.0.0.9');

    expect(
      api.logLines().flatMap((line) => (line.event === 'auth.login_failed' ? [line.ip] : [])),
    ).toEqual(['203.0.113.7', '10.0.0.9']);
  });

  it('records no login when the session cannot be stored', async () => {
    await api.close();
    api = await startApi(db, (dependencies) => ({
      ...dependencies,
      session: {
        ...dependencies.session,
        store: {
          ...dependencies.session.store,
          set: (_sid, _session, done) => done(new Error('read only')),
          compareAndSet: (_sid, _expected, _session, done) => done(new Error('read only')),
        },
      },
    }));

    const response = await api.login(A);

    expect(response.statusCode).toBe(500);
    expect(codeOf(response)).toBe('INTERNAL');
    expect(await rows('select * from activity_event')).toEqual([]);
  });

  it('signs in although expired sessions cannot be removed', async () => {
    await api.close();
    api = await startApi(db, (dependencies) => ({
      ...dependencies,
      auth: {
        ...dependencies.auth,
        deleteExpiredSessions: () => Promise.reject(new Error('locked')),
      },
    }));

    expect((await api.login(A)).statusCode).toBe(200);
  });

  it('answers both of two sign-ins that a signed-in browser sends at once', async () => {
    const { cookie } = await api.signIn(A);

    const both = await Promise.all([
      api.login(A, PASSWORD, cookie),
      api.login(A, PASSWORD, cookie),
    ]);

    expect(both.map((response) => response.statusCode)).toEqual([200, 200]);
  });

  it('refuses a sign-in name with a zero byte like any unknown name', async () => {
    const response = await api.login('a\u0000');

    expect(response.statusCode).toBe(401);
    expect(codeOf(response)).toBe('INVALID_CREDENTIALS');
  });

  it('logs only the start of a very long sign-in name', async () => {
    await api.login('n'.repeat(5000));

    expect(api.logs()).not.toContain('n'.repeat(500));
  });

  it('refuses a body far larger than any request of the app', async () => {
    const response = await api.login('n'.repeat(200_000));

    expect(codeOf(response)).toBe('VALIDATION');
  });

  it.each([
    ['that is not JSON', '{', 'application/json'],
    ['with an unknown field', '{"loginIdentifier":"a","password":"b","storeId":"c"}', 'application/json'],
    ['with a missing field', '{"loginIdentifier":"a"}', 'application/json'],
    ['of another type', 'loginIdentifier=a', 'application/x-www-form-urlencoded'],
    ['sent as text', '{"loginIdentifier":"a","password":"b"}', 'text/plain'],
  ])('refuses a body %s', async (_, payload, type) => {
    const response = await api.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload,
      headers: { 'content-type': type },
    });

    expect(response.statusCode).toBe(422);
    expect(codeOf(response)).toBe('VALIDATION');
  });

  it.each([
    ['/api/vehicles/%', 422, 'VALIDATION'],
    [`/api/vehicles/${'1'.repeat(200)}`, 404, 'NOT_FOUND'],
  ])('answers the unreadable address %s in the shared form', async (url, status, code) => {
    const response = await api.app.inject({ url });

    expect([response.statusCode, codeOf(response)]).toEqual([status, code]);
    expect(response.headers['x-request-id']).toEqual(expect.any(String));
    expect(api.logLines().at(-1)).toMatchObject({ res: { statusCode: status } });
  });

  it('answers an unknown path with NOT_FOUND', async () => {
    const response = await api.app.inject({ url: '/api/nothing' });

    expect(response.statusCode).toBe(404);
    expect(codeOf(response)).toBe('NOT_FOUND');
  });
});

describe('the sign-in limit', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: Date.now() }));

  it('refuses the sixth attempt in 15 minutes, also with the right password', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await api.login(A, 'wrong')).statusCode).toBe(401);
    }

    const sixth = await api.login(A);

    expect(sixth.statusCode).toBe(429);
    expect(codeOf(sixth)).toBe('RATE_LIMITED');
    expect(await rows('select * from session')).toEqual([]);
  });

  it('lifts after the window, however many attempts were refused', async () => {
    for (let attempt = 0; attempt < 8; attempt += 1) await api.login(A, 'wrong');
    later(14 * MINUTE);
    expect((await api.login(A)).statusCode).toBe(429);

    later(MINUTE + 1);

    expect((await api.login(A)).statusCode).toBe(200);
  });

  it('counts each sign-in name and address apart', async () => {
    for (let attempt = 0; attempt < 6; attempt += 1) await api.login(A, 'wrong');

    expect((await api.login(B)).statusCode).toBe(200);
    const elsewhere = await api.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { loginIdentifier: A, password: PASSWORD },
      remoteAddress: '10.0.0.9',
    });
    expect(elsewhere.statusCode).toBe(200);
  });

  it('does not count a request that cannot be read', async () => {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      await api.app.inject({ method: 'POST', url: '/api/auth/login', payload: {} });
    }

    expect((await api.login(A)).statusCode).toBe(200);
  });
});

describe('a session', () => {
  it('holds its anti-forgery secret from sign-in, so that no parallel request loses it', async () => {
    await api.login(A);

    const [row] = await rows('select sess from session');
    expect(row.sess._csrf).toEqual(expect.any(String));
  });

  it('keeps the token valid after requests that ran at once', async () => {
    const response = await api.login(A);
    const cookies = { sid: sidCookie(response)?.value ?? '' };
    const [first] = await Promise.all([
      api.app.inject({ url: '/api/auth/me', cookies }),
      api.app.inject({ url: '/api/config', cookies }),
      api.app.inject({ url: '/api/auth/me', cookies }),
    ]);

    const logout = await api.app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      cookies,
      headers: { 'x-csrf-token': (first.json() as { csrfToken: string }).csrfToken },
    });

    expect(logout.statusCode).toBe(204);
  });

  it('ends at sign-out, at once', async () => {
    const { cookie, token } = await api.signIn(A);

    const response = await api.app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      cookies: { sid: cookie },
      headers: { 'x-csrf-token': token },
    });

    expect(response.statusCode).toBe(204);
    expect(sidCookie(response)).toMatchObject({ value: '' });
    expect(await rows('select * from session')).toEqual([]);
    expect((await me(cookie)).statusCode).toBe(401);
  });

  it('is refused after 8 idle hours', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() });
    const { cookie } = await api.signIn(A);

    later(8 * HOUR + 1000);

    const response = await me(cookie);
    expect(response.statusCode).toBe(401);
    expect(codeOf(response)).toBe('UNAUTHENTICATED');
  });

  it('gets its full idle time again with each request', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() });
    const { cookie } = await api.signIn(A);

    for (let step = 0; step < 3; step += 1) {
      later(7 * HOUR);
      expect((await me(cookie)).statusCode).toBe(200);
    }
  });

  it('is removed once expired, when someone signs in', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() });
    await api.signIn(A);
    later(9 * HOUR);

    await api.signIn(B);

    expect(await rows('select * from session')).toHaveLength(1);
  });

  it('is not accepted from a forged cookie, and nothing is written', async () => {
    const { cookie } = await api.signIn(A);
    const before = await rows('select * from session');

    for (const forged of [`${cookie}x`, 'made-up', cookie.slice(0, -4)]) {
      expect((await me(forged)).statusCode).toBe(401);
    }
    expect(await rows('select * from session')).toEqual(before);
  });

  it('is removed when its store does not hold its user', async () => {
    const { cookie } = await api.signIn(A);
    const { store } = await api.signIn(B);
    await db.pool.query(
      `update session set sess = jsonb_set(sess, '{storeId}', to_jsonb($1::text))
        where sess->>'storeId' <> $1`,
      [store.id],
    );

    const response = await me(cookie);

    expect(response.statusCode).toBe(401);
    expect(await rows('select * from session')).toHaveLength(1);
  });

  it('shows the configured policy, with active actions only', async () => {
    const policy = loadPolicy();
    const [first, ...rest] = policy.actions;
    await api.close();
    api = await startApi(db, (dependencies) => ({
      ...dependencies,
      policy: { ...policy, actions: [{ ...first!, active: false }, ...rest] },
    }));
    const { cookie } = await api.signIn(A);

    const response = await api.app.inject({ url: '/api/config', cookies: { sid: cookie } });

    const config = configSchema.parse(response.json());
    expect(config.agingThresholdDays).toBe(policy.aging_threshold_days);
    expect(config.actions.map((action) => action.code)).toEqual(rest.map((a) => a.code));
    expect(config).toMatchObject({
      currency: policy.currency,
      locale: policy.display_format.locale,
    });
  });
});
