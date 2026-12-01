import { describe, expect, it } from 'vitest';
import { createLogin } from '../../src/modules/auth/application/login';
import { fakeDependencies } from '../support/server';

describe('sign-in', () => {
  it('recovers when the first check of an unknown name failed', async () => {
    let calls = 0;
    const { auth } = fakeDependencies();
    const login = createLogin({
      ...auth,
      hasher: {
        verify: () => Promise.resolve(false),
        hash: () =>
          calls++ === 0 ? Promise.reject(new Error('no memory')) : Promise.resolve('hash'),
      },
    });
    const session = { start: () => Promise.resolve(), end: () => Promise.resolve() };

    await expect(login('nobody', 'x', session)).rejects.toThrow('no memory');
    await expect(login('nobody', 'x', session)).resolves.toBeNull();
  });
});
