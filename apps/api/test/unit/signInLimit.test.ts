// The sign-in limit holds against many names and addresses. Needs no database.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fakeServer } from '../support/server';

let app: Awaited<ReturnType<typeof fakeServer>>;
beforeAll(async () => {
  app = await fakeServer();
});
afterAll(() => app.close());

const attempt = async (loginIdentifier: string, remoteAddress = '127.0.0.1') =>
  (
    await app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { loginIdentifier, password: 'x' },
      remoteAddress,
    })
  ).statusCode;

describe('the sign-in limit', () => {
  it('still refuses a name after attempts on thousands of other names', async () => {
    for (let i = 0; i < 6; i += 1) await attempt('victim');

    for (let i = 0; i < 5100; i += 1) await attempt(`other-${i}`);

    expect(await attempt('victim')).toBe(429);
  }, 60_000);

  it('counts the addresses of one IPv6 network together', async () => {
    for (let i = 1; i <= 5; i += 1) await attempt('manager', `2001:db8::${i}`);

    expect(await attempt('manager', '2001:db8::ffff')).toBe(429);
    expect(await attempt('manager', '2001:db8:1::1')).toBe(401);
  });
});
