import { errorCodeSchema, errorEnvelopeSchema } from '@inventory/contracts';
import { describe, expect, it, vi } from 'vitest';
import { memoryStore, type KeyValueStore } from '../src/storage';
import { A, B, PASSWORD, useMock } from './helpers';

let full = false;
const quota = (): KeyValueStore => {
  const store = memoryStore();
  return {
    ...store,
    set(key, value) {
      if (full) throw new Error('quota');
      store.set(key, value);
    },
  };
};

describe('error codes (SC-001, simulated by the mock)', () => {
  const mock = useMock({ storage: quota });

  it('produces every contracted code without the demo controls', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const seen = new Set<string>();
    const call = async (...args: Parameters<typeof mock.call>) => {
      const response = await mock.call(...args);
      const error = errorEnvelopeSchema.safeParse(response.body);
      if (error.success) {
        // No internal detail leaves the mock.
        expect(response.text).not.toMatch(/stack|at .+:\d+:\d+|quota/);
        seen.add(error.data.error.code);
      }
    };
    const login = (loginIdentifier: string, password: string) =>
      call('login', { body: { loginIdentifier, password } });
    const idOf = (stock: string) =>
      mock.context().loaded().vehicles.find((vehicle) => vehicle.stockNumber === stock)?.id ?? '';
    const log = (id: string, actionCode: string, token: string) =>
      call('logAction', { params: { id }, body: { actionCode }, token });

    await call('me');
    await login(B, 'wrong');
    for (let attempt = 0; attempt < 5; attempt += 1) await login(B, PASSWORD);
    const { token } = await mock.signIn(A);
    await log(idOf('N-DAY91'), 'NO_ACTION', 'wrong');
    await call('inventory', { query: { page: '0' } });
    await log(idOf('N-DAY91'), 'MADE_UP', token);
    await log('unknown', 'NO_ACTION', token);
    await log(idOf('N-DAY90'), 'NO_ACTION', token);
    const keyed = (note: string) =>
      call('logAction', {
        params: { id: idOf('N-DAY91') },
        body: { actionCode: 'NO_ACTION', note },
        token,
        key: 'submission-0001',
      });
    await keyed('one');
    await keyed('two');
    full = true;
    await log(idOf('N-DAY91'), 'NO_ACTION', token);
    full = false;

    expect([...seen].sort()).toEqual([...errorCodeSchema.options].sort());
    vi.restoreAllMocks();
  });
});
