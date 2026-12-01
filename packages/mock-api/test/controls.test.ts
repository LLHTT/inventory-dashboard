import { errorCodeSchema, vehicleDetailSchema } from '@inventory/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { errorStatus } from '../src/errors';
import { memoryStore, PREFIX } from '../src/storage';
import { A, errorCode, useMock } from './helpers';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('demo controls', () => {
  let shared = memoryStore();
  const mock = useMock({ storage: () => (shared = memoryStore()) });
  const idOf = (stock: string) =>
    mock.context().loaded().vehicles.find((vehicle) => vehicle.stockNumber === stock)?.id ?? '';
  const status = async (id: string) => (await mock.call(id)).status;
  /** How long one call took, and whether the mock scheduled the forced wait for it. */
  const timed = async (id: string) => {
    const timers = vi.spyOn(globalThis, 'setTimeout');
    const start = performance.now();
    await mock.call(id);
    const took = performance.now() - start;
    const waited = timers.mock.calls.some(([, milliseconds]) => milliseconds === DELAY);
    timers.mockRestore();
    return { took, waited };
  };
  // An unusual number, so that no other timer is taken for it.
  const DELAY = 61;

  it('delays one route or all of them, until cleared', async () => {
    mock.controls().delay(DELAY, 'health');
    await mock.signIn(A);
    const delayed = await timed('health');
    expect(delayed.waited).toBe(true);
    // A busy machine can only make this longer.
    expect(delayed.took).toBeGreaterThanOrEqual(55);
    expect((await timed('config')).waited).toBe(false);

    mock.controls().delay(DELAY);
    expect((await timed('config')).waited).toBe(true);

    mock.controls().clear();
    expect((await timed('health')).waited).toBe(false);
  });

  it.each(errorCodeSchema.options)('forces %s with its status', async (code) => {
    mock.controls().fail(code);
    const response = await mock.call('health');

    expect([response.status, errorCode(response.body)]).toEqual([errorStatus[code], code]);
  });

  it('forces a failure on one route only', async () => {
    mock.controls().fail('INTERNAL', 'config');
    await mock.signIn(A);

    expect([await status('config'), await status('health')]).toEqual([500, 200]);
  });

  it('applies before every other check and writes nothing', async () => {
    const { token } = await mock.signIn(A);
    mock.controls().fail('INTERNAL');
    const before = mock.snapshot();
    const response = await mock.call('logAction', {
      params: { id: idOf('N-DAY91') },
      body: { actionCode: 'NO_ACTION' },
      token,
    });
    // No session is needed to be refused, and nothing changes.
    expect(response.status).toBe(500);
    await mock.call('login', { body: {} });
    expect(mock.snapshot()).toEqual(before);
  });

  it('keeps settings and events for a new mock on the same storage', async () => {
    const { token } = await mock.signIn(A);
    await mock.call('logAction', {
      params: { id: idOf('N-DAY91') },
      body: { actionCode: 'NO_ACTION' },
      token,
    });
    mock.controls().fail('RATE_LIMITED', 'facets');
    mock.reload();

    expect(await status('me')).toBe(200);
    expect(await status('facets')).toBe(429);
    const detail = await mock.call('vehicle', { params: { id: idOf('N-DAY91') } });
    expect(vehicleDetailSchema.parse(detail.body).history).toHaveLength(1);
  });

  it('reset removes only mock data and restores the seeded history', async () => {
    shared.set('unrelated', 'kept');
    const { token } = await mock.signIn(A);
    await mock.call('logAction', {
      params: { id: idOf('N-SHARED') },
      body: { actionCode: 'NO_ACTION' },
      token,
    });
    mock.context().records.clear();

    expect(shared.keys()).toEqual(['unrelated']);
    await mock.signIn(A);
    const detail = await mock.call('vehicle', { params: { id: idOf('N-SHARED') } });
    expect(vehicleDetailSchema.parse(detail.body).history).toHaveLength(2);
  });

  it('keeps health working and allows a reset when stored data is unreadable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    shared.set(`${PREFIX}version`, '0');

    expect(await status('health')).toBe(200);
    const response = await mock.call('login', {
      body: { loginIdentifier: A, password: 'demo-password' },
    });
    expect([response.status, errorCode(response.body)]).toEqual([500, 'INTERNAL']);
    expect(response.text).toContain('Reset the demo data');
    mock.context().records.clear();
    await mock.signIn(A);
  });

  it.each([
    ['an unknown error', () => mock.controls().fail('BOOM' as 'INTERNAL')],
    ['an unknown route', () => mock.controls().fail('INTERNAL', 'nowhere' as 'health')],
    ['a negative delay', () => mock.controls().delay(-1)],
  ])('refuses %s', (_case, control) => {
    expect(control).toThrow();
  });

  it('gives the same results on any calendar day (SC-005)', async () => {
    const run = async (today: string) => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(today));
      mock.reload();
      mock.context().records.clear();
      const { token } = await mock.signIn(A);
      const bodies = [
        await mock.call('inventory'),
        await mock.call('inventory', { query: { minDays: '91' } }),
        await mock.call('facets'),
        await mock.call('dataQuality'),
        await mock.call('vehicle', { params: { id: idOf('N-SHARED') } }),
        await mock.call('logAction', {
          params: { id: idOf('N-DAY91') },
          body: { actionCode: 'NO_ACTION' },
          token,
        }),
      ].map((response) => response.body);
      vi.useRealTimers();
      // The ID of the new event is generated.
      return JSON.stringify(bodies).replace(/("event":\{"id":")[^"]+/, '$1new');
    };

    const first = await run('2026-01-01T00:00:00Z');
    expect(await run('2027-06-15T12:00:00Z')).toBe(first);
    expect(await run('2031-12-31T23:59:59Z')).toBe(first);
  });
});
