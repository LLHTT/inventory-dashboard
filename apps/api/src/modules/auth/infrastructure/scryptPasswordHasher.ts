// Salted scrypt from the standard library (ADR-0012). The hash holds its parameters:
// scrypt$N$r$p$salt$key.
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';
import type { PasswordHasher } from '../application/ports';

const COST = { N: 2 ** 15, r: 8, p: 1 };
const SALT_BYTES = 16;
const KEY_BYTES = 32;
// Node's own limit is just below what these parameters need.
const MAX_MEMORY = 64 * 1024 * 1024;
const FORMAT = /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([\w-]+)\$([\w-]+)$/;

const derive = (password: string, salt: Buffer, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, KEY_BYTES, { ...options, maxmem: MAX_MEMORY }, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });

export const scryptPasswordHasher: PasswordHasher = {
  async hash(password) {
    const salt = randomBytes(SALT_BYTES);
    const key = await derive(password, salt, COST);
    const parts = ['scrypt', COST.N, COST.r, COST.p];
    return [...parts, salt.toString('base64url'), key.toString('base64url')].join('$');
  },

  async verify(password, hash) {
    const match = FORMAT.exec(hash);
    if (!match) return false;
    const [, N, r, p, salt, expected] = match;
    const wanted = Buffer.from(expected ?? '', 'base64url');
    // Zero would make Node use its default instead of the stored value.
    if (wanted.length !== KEY_BYTES || [N, r, p].some((value) => Number(value) === 0)) {
      return false;
    }
    try {
      const key = await derive(password, Buffer.from(salt ?? '', 'base64url'), {
        N: Number(N),
        r: Number(r),
        p: Number(p),
      });
      return timingSafeEqual(key, wanted);
    } catch (error) {
      // Parameters that cannot be used: the hash cannot be read. Anything else is a fault.
      if ((error as NodeJS.ErrnoException).code === 'ERR_CRYPTO_INVALID_SCRYPT_PARAMS') {
        return false;
      }
      throw error;
    }
  },
};
