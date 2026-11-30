import {
  loginResponseSchema,
  meSchema,
  routes,
  type RouteDefinition,
} from '@inventory/contracts';
import { describe, expect, it } from 'vitest';
import { A, B, errorCode, PASSWORD, useMock } from './helpers';

const HOUR = 3_600_000;
const MINUTE = 60_000;

describe('sign-in and sessions (simulated by the mock)', () => {
  const mock = useMock();
  const login = (loginIdentifier: string, password = PASSWORD) =>
    mock.call('login', { body: { loginIdentifier, password } });

  it('signs in, reports the session and signs out', async () => {
    const response = await login(A);
    const { user, store } = loginResponseSchema.parse(response.body);

    expect([response.status, user.loginIdentifier]).toEqual([200, A]);
    const me = meSchema.parse((await mock.call('me')).body);
    expect(me.store).toEqual(store);

    expect((await mock.call('logout', { token: me.csrfToken })).status).toBe(204);
    expect((await mock.call('me')).status).toBe(401);
  });

  it('never returns the password or its digest', async () => {
    const response = await login(A);

    expect(response.text).not.toMatch(/password|digest/i);
  });

  it('answers an unknown user and a wrong password alike', async () => {
    const wrong = await login(A, 'nope');
    const unknown = await login('nobody', PASSWORD);

    for (const response of [wrong, unknown]) {
      expect(response.status).toBe(401);
      expect(errorCode(response.body)).toBe('INVALID_CREDENTIALS');
    }
    const strip = (text: string) => text.replace(/"requestId":"[^"]+"/, '');
    expect(strip(wrong.text)).toBe(strip(unknown.text));
    expect((await mock.call('me')).status).toBe(401);
  });

  it('limits the sixth attempt in 15 minutes, per sign-in name, then releases it', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect((await login(A, 'nope')).status).toBe(401);
    }
    const limited = await login(A);
    expect([limited.status, errorCode(limited.body)]).toEqual([429, 'RATE_LIMITED']);
    expect((await login(B)).status).toBe(200);

    mock.clock().advance(15 * MINUTE - 1);
    expect((await login(A)).status).toBe(429);
    mock.clock().advance(1);
    // Refused attempts were not counted, so the window has emptied.
    expect((await login(A)).status).toBe(200);
  });

  it('expires a session after 8 hours without a request', async () => {
    await mock.signIn(A);
    mock.clock().advance(7 * HOUR);
    expect((await mock.call('me')).status).toBe(200);
    mock.clock().advance(7 * HOUR);
    expect((await mock.call('me')).status).toBe(200);
    mock.clock().advance(8 * HOUR + 1);
    expect((await mock.call('me')).status).toBe(401);
  });

  it.each(['never signed in', 'expired', 'signed out'])(
    'AC-22: (simulated) returns no data and writes nothing: %s',
    async (state) => {
      let token = 'none';
      if (state !== 'never signed in') token = (await mock.signIn(A)).token;
      if (state === 'expired') mock.clock().advance(8 * HOUR + 1);
      if (state === 'signed out') await mock.call('logout', { token });
      const stored = () =>
        Object.keys(mock.snapshot()).filter((key) => /:(action|activity):/.test(key));
      const before = stored();
      const protectedIds = Object.entries(routes as Record<string, RouteDefinition>)
        .filter(([, route]) => route.session)
        .map(([id]) => id);

      expect(protectedIds).toContain('logAction');
      for (const id of protectedIds) {
        const response = await mock.call(id, {
          params: { id: mock.context().loaded().vehicles[0]?.id ?? '' },
          body: id === 'logAction' ? { actionCode: 'UNDER_REVIEW' } : undefined,
          token,
        });
        expect([id, response.status, errorCode(response.body)]).toEqual([
          id,
          401,
          'UNAUTHENTICATED',
        ]);
        expect(Object.keys(response.body as object)).toEqual(['error']);
      }
      expect(stored()).toEqual(before);
    },
  );

  it('keeps one session, which a new sign-in replaces', async () => {
    await mock.signIn(A);
    await mock.signIn(B);

    expect(meSchema.parse((await mock.call('me')).body).user.loginIdentifier).toBe(B);
    expect(Object.keys(mock.snapshot()).filter((key) => key.includes(':session:'))).toHaveLength(1);
  });

  it.each([undefined, '', 'wrong'])(
    'refuses a write with the token "%s" and changes nothing',
    async (token) => {
      await mock.signIn(A);
      const before = mock.snapshot();
      const response = await mock.call('logout', { token });

      expect([response.status, errorCode(response.body)]).toEqual([403, 'CSRF']);
      expect(mock.snapshot()).toEqual(before);
    },
  );

  it('checks the session before the token', async () => {
    const response = await mock.call('logout', { token: 'wrong' });

    expect(errorCode(response.body)).toBe('UNAUTHENTICATED');
  });

  it.each([
    ['a missing password', { body: { loginIdentifier: A } }],
    ['an extra field', { body: { loginIdentifier: A, password: PASSWORD, storeId: 'x' } }],
    ['text that is not JSON', { rawBody: '{' }],
    ['a form body', { rawBody: 'a=b', contentType: 'application/x-www-form-urlencoded' }],
  ])('rejects %s as invalid input', async (_case, init) => {
    const response = await mock.call('login', init);

    expect([response.status, errorCode(response.body)]).toEqual([422, 'VALIDATION']);
    expect(mock.snapshot()).toEqual({});
  });
});
