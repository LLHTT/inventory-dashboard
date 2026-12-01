import { describe, expect, it } from 'vitest';
import { scryptPasswordHasher as hasher } from '../../src/modules/auth';

describe('password hashing (ADR-0012)', () => {
  it('keeps no plain text, and salts each hash', async () => {
    const first = await hasher.hash('demo-password');
    const second = await hasher.hash('demo-password');

    expect(first).toMatch(/^scrypt\$32768\$8\$1\$[\w-]+\$[\w-]+$/);
    expect(first).not.toContain('demo-password');
    expect(second).not.toBe(first);
  });

  it('accepts the password of a hash, and no other', async () => {
    const hash = await hasher.hash('demo-password');

    await expect(hasher.verify('demo-password', hash)).resolves.toBe(true);
    await expect(hasher.verify('demo-passwore', hash)).resolves.toBe(false);
    await expect(hasher.verify('', hash)).resolves.toBe(false);
  });

  it.each(['', 'plain', 'scrypt$32768$8$1$salt', 'argon2$32768$8$1$c2FsdA$a2V5'])(
    'accepts no password against the unreadable hash %j',
    async (hash) => {
      await expect(hasher.verify('plain', hash)).resolves.toBe(false);
    },
  );

  it.each(['scrypt$3$8$1$', 'scrypt$1048576$8$1$', 'scrypt$32768$8$0$'])(
    'accepts no password against a hash with unusable parameters %j',
    async (start) => {
      const hash = await hasher.hash('demo-password');
      const damaged = start + hash.split('$').slice(4).join('$');

      await expect(hasher.verify('demo-password', damaged)).resolves.toBe(false);
    },
  );

  it('accepts no password against a hash whose key was cut off', async () => {
    const hash = await hasher.hash('demo-password');
    const cut = hash.slice(0, hash.lastIndexOf('$') + 1);

    await expect(hasher.verify('demo-password', cut)).resolves.toBe(false);
  });
});
