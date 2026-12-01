import {
  inventoryPageSchema,
  logActionResponseSchema,
  vehicleDetailSchema,
} from '@inventory/contracts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadPolicy } from '../src/config';
import { createClock } from '../src/clock';
import { createMock } from '../src/createMock';
import { seed } from '../src/seed';
import { memoryStore, type KeyValueStore } from '../src/storage';
import { A, errorCode, useMock } from './helpers';

let full = false;
const quota = (): KeyValueStore => {
  const store = memoryStore();
  return {
    ...store,
    set(key, value) {
      if (full && key.includes(':action:')) throw new Error('quota');
      store.set(key, value);
    },
  };
};
afterEach(() => {
  full = false;
  vi.restoreAllMocks();
});

describe('logging actions (simulated by the mock)', () => {
  const mock = useMock({ storage: quota });
  const idOf = (stock: string) =>
    mock.context().loaded().vehicles.find((vehicle) => vehicle.stockNumber === stock)?.id ?? '';
  const stored = () =>
    Object.entries(mock.snapshot())
      .filter(([key]) => key.includes(':action:'))
      .map(([, value]) => JSON.parse(String(value)) as Record<string, unknown>);
  const detail = async (stock: string) =>
    vehicleDetailSchema.parse(
      (await mock.call('vehicle', { params: { id: idOf(stock) } })).body,
    );
  const signIn = async () => (await mock.signIn(A)).token;
  const log = (token: string, stock: string, body: unknown) =>
    mock.call('logAction', { params: { id: idOf(stock) }, body, token });

  describe('the idempotency key', () => {
    const body = { actionCode: 'UNDER_REVIEW', note: 'Check' };
    const keyed = (token: string, stock: string, content: unknown, key = 'submission-0001') =>
      mock.call('logAction', { params: { id: idOf(stock) }, body: content, token, key });

    it('answers a repeated submission with the first event', async () => {
      const token = await signIn();
      const first = await keyed(token, 'N-DAY91', body);

      const again = await keyed(token, 'N-DAY91', body);

      expect([first.status, again.status]).toEqual([201, 201]);
      expect(again.body).toEqual(first.body);
      expect(stored()).toHaveLength(1);
    });

    it('reads the vehicle ID in either letter case', async () => {
      const token = await signIn();
      await keyed(token, 'N-DAY91', body);

      const response = await mock.call('logAction', {
        params: { id: idOf('N-DAY91').toUpperCase() },
        body,
        token,
        key: 'submission-0001',
      });

      expect(response.status).toBe(201);
      expect(stored()).toHaveLength(1);
    });

    it('answers it also when the vehicle no longer ages', async () => {
      const token = await signIn();
      const first = await keyed(token, 'N-DAY91', body);
      mock.setPolicy({ ...loadPolicy(), aging_threshold_days: 1000 });

      const again = await keyed(token, 'N-DAY91', body);

      expect(again.status).toBe(201);
      expect(logActionResponseSchema.parse(again.body).event.id).toBe(
        logActionResponseSchema.parse(first.body).event.id,
      );
    });

    it.each([
      ['another note', 'N-DAY91', { ...body, note: 'Other' }],
      ['another action', 'N-DAY91', { ...body, actionCode: 'NO_ACTION' }],
      ['another vehicle', 'N-NOVIN', body],
    ])('refuses the key with %s, and creates nothing', async (_, stock, content) => {
      const token = await signIn();
      await keyed(token, 'N-DAY91', body);

      const response = await keyed(token, stock, content);

      expect([response.status, errorCode(response.body)]).toEqual([
        409,
        'IDEMPOTENCY_CONFLICT',
      ]);
      expect(stored()).toHaveLength(1);
    });

    it('AC-23: (simulated) answers NOT_FOUND for a used key on a vehicle that the store does not hold', async () => {
      const token = await signIn();
      await keyed(token, 'N-DAY91', body);

      const response = await keyed(token, 'H-001', body);

      expect([response.status, errorCode(response.body)]).toEqual([404, 'NOT_FOUND']);
    });

    it.each(['a\u0000b', 'a\ud800b'])('refuses the unstorable note %j', async (note) => {
      const token = await signIn();

      const response = await keyed(token, 'N-DAY91', { ...body, note });

      expect([response.status, errorCode(response.body)]).toEqual([422, 'VALIDATION']);
    });

    it('refuses a malformed key', async () => {
      const token = await signIn();

      const response = await keyed(token, 'N-DAY91', body, 'short');

      expect([response.status, errorCode(response.body)]).toEqual([422, 'VALIDATION']);
      expect(stored()).toEqual([]);
    });
  });

  it('records the user, store, time and write-time snapshot itself (MR-03)', async () => {
    const { user, store, token } = await mock.signIn(A);
    const response = await log(token, 'N-DAY91', { actionCode: 'UNDER_REVIEW', note: 'Check' });
    const result = logActionResponseSchema.parse(response.body);

    expect(response.status).toBe(201);
    expect(result.event).toMatchObject({ note: 'Check', userName: user.displayName });
    expect(result.currentAction).toEqual({ code: 'UNDER_REVIEW', label: 'Under Review' });
    expect(stored()).toEqual([
      {
        id: result.event.id,
        storeId: store.id,
        userId: user.id,
        vehicleId: idOf('N-DAY91'),
        actionCode: 'UNDER_REVIEW',
        note: 'Check',
        createdAt: result.event.createdAt,
        inStockSinceAtEvent: '2026-08-28',
        daysInStockAtEvent: 91,
        thresholdAtEvent: 90,
      },
    ]);
  });

  it.each([
    ['an unknown code', { actionCode: 'MADE_UP' }, 'INVALID_ACTION_CODE'],
    ['an empty code', { actionCode: '' }, 'INVALID_ACTION_CODE'],
    ['only a note', { note: 'Call the buyer' }, 'VALIDATION'],
  ])('AC-24: (simulated) rejects %s and creates no event', async (_case, body, code) => {
    const response = await log(await signIn(), 'N-DAY91', body);

    expect([response.status, errorCode(response.body)]).toEqual([422, code]);
    expect(stored()).toEqual([]);
  });

  it('AC-24: (simulated) rejects a code that is no longer active', async () => {
    const token = await signIn();
    const policy = loadPolicy();
    mock.setPolicy({
      ...policy,
      actions: policy.actions.map((action) => ({
        ...action,
        active: action.code !== 'UNDER_REVIEW',
      })),
    });
    const response = await log(token, 'N-DAY91', { actionCode: 'UNDER_REVIEW' });

    expect(errorCode(response.body)).toBe('INVALID_ACTION_CODE');
    expect(stored()).toEqual([]);
  });

  it.each(['N-DAY90', 'N-TRANSIT', 'N-SOLD'])(
    'AC-25: (simulated) rejects an action on %s',
    async (stock) => {
      const response = await log(await signIn(), stock, { actionCode: 'UNDER_REVIEW' });

      expect([response.status, errorCode(response.body)]).toEqual([409, 'VEHICLE_NOT_AGING']);
      expect(stored()).toEqual([]);
    },
  );

  it.each(['TRANSFER_TO_ANOTHER_STORE', 'PRICE_REDUCTION_PLANNED'])(
    'AC-28: (simulated) accepts %s with only the code and changes nothing else',
    async (actionCode) => {
      const token = await signIn();
      const vehicles = structuredClone(mock.context().loaded().vehicles);
      const events = structuredClone(mock.context().loaded().actions);
      const before = await detail('N-DAY91');

      expect((await log(token, 'N-DAY91', { actionCode })).status).toBe(201);

      const after = await detail('N-DAY91');
      expect(after.vehicle).toEqual({ ...before.vehicle, currentAction: after.vehicle.currentAction });
      expect(after.vehicle.currentAction?.code).toBe(actionCode);
      const list = inventoryPageSchema.parse(
        (await mock.call('inventory', { query: { minDays: '91', maxDays: '91' } })).body,
      );
      expect(
        list.items.find((item) => item.id === idOf('N-DAY91'))?.currentAction?.code,
      ).toBe(actionCode);
      expect(mock.context().loaded().vehicles).toEqual(vehicles);
      expect(mock.context().loaded().actions).toEqual(events);
      expect(stored()).toHaveLength(1);
    },
  );

  it.each(['PUT', 'PATCH', 'DELETE'])(
    'AC-30: (simulated) no route accepts %s on an event',
    async (method) => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const token = await signIn();
      const response = await log(token, 'N-DAY91', { actionCode: 'UNDER_REVIEW' });
      const { event } = logActionResponseSchema.parse(response.body);
      const before = mock.snapshot();
      const vehicle = `/vehicles/${idOf('N-DAY91')}`;

      for (const path of [vehicle, `${vehicle}/actions`, `${vehicle}/actions/${event.id}`]) {
        await expect(mock.send(method, path, { body: {}, token })).rejects.toThrow();
      }
      expect(mock.snapshot()).toEqual(before);
    },
  );

  it('AC-34: (simulated) an event keeps its snapshot when the threshold changes', async () => {
    const token = await signIn();
    await log(token, 'N-DAY91', { actionCode: 'NO_ACTION' });
    const written = stored();
    mock.setPolicy({ ...loadPolicy(), aging_threshold_days: 30 });
    mock.clock().setNow('2026-12-27T18:00:00.000Z');
    await detail('N-DAY91');

    expect(stored()).toEqual(written);
    expect(written[0]).toMatchObject({
      inStockSinceAtEvent: '2026-08-28',
      daysInStockAtEvent: 91,
      thresholdAtEvent: 90,
    });
  });

  it('AR-03: logs the same code again as a new event, newest first', async () => {
    const token = await signIn();
    await log(token, 'N-DAY91', { actionCode: 'UNDER_REVIEW' });
    const first = stored();
    await log(token, 'N-DAY91', { actionCode: 'UNDER_REVIEW' });
    const { history } = await detail('N-DAY91');

    expect(history).toHaveLength(2);
    expect(stored()).toEqual(expect.arrayContaining(first));
    expect(Date.parse(history[0]?.createdAt ?? '')).toBeGreaterThan(
      Date.parse(history[1]?.createdAt ?? ''),
    );
  });

  it.each(['N-NOVIN', 'N-SHORTVIN', 'N-DUP1'])(
    'AR-10: accepts an action on %s and references its vehicle ID',
    async (stock) => {
      const response = await log(await signIn(), stock, { actionCode: 'UNDER_REVIEW' });

      expect(response.status).toBe(201);
      expect(stored().map((event) => event.vehicleId)).toEqual([idOf(stock)]);
      expect((await detail('N-DUP2')).history).toEqual([]);
    },
  );

  it.each([
    ['a blank note', '   ', null],
    ['a note of 1,000 characters', 'x'.repeat(1000), 'x'.repeat(1000)],
  ])('stores %s', async (_case, note, expected) => {
    await log(await signIn(), 'N-DAY91', { actionCode: 'UNDER_REVIEW', note });

    expect(stored()[0]?.note).toBe(expected);
  });

  it.each<[string, { body?: unknown; rawBody?: string; contentType?: string }]>([
    ['a note of 1,001 characters', { body: { actionCode: 'NO_ACTION', note: 'x'.repeat(1001) } }],
    ['a note that is not text', { body: { actionCode: 'NO_ACTION', note: 5 } }],
    ['a store ID', { body: { actionCode: 'NO_ACTION', storeId: 'x' } }],
    ['a time', { body: { actionCode: 'NO_ACTION', createdAt: '2020-01-01T00:00:00Z' } }],
    ['text that is not JSON', { rawBody: '{' }],
    ['a body not sent as JSON', { rawBody: '{}', contentType: 'text/plain' }],
    ['no body', {}],
  ])('rejects %s as invalid input', async (_case, init) => {
    const token = await signIn();
    const response = await mock.call('logAction', {
      ...init,
      params: { id: idOf('N-DAY91') },
      token,
    });

    expect([response.status, errorCode(response.body)]).toEqual([422, 'VALIDATION']);
    expect(stored()).toEqual([]);
  });

  it('checks the session, then the token, then the input, then the vehicle', async () => {
    const bad = { actionCode: 'MADE_UP' };
    const unknown = { params: { id: 'unknown' } };
    const call = async (init: Parameters<typeof mock.call>[1]) =>
      errorCode((await mock.call('logAction', init)).body);

    expect(await call({ ...unknown, body: {} })).toBe('UNAUTHENTICATED');
    const token = await signIn();
    expect(await call({ ...unknown, body: {}, token: 'wrong' })).toBe('CSRF');
    expect(await call({ ...unknown, body: bad, token })).toBe('INVALID_ACTION_CODE');
    expect(await call({ ...unknown, body: { actionCode: 'NO_ACTION' }, token })).toBe('NOT_FOUND');
    expect(stored()).toEqual([]);
  });

  it('shows nothing as logged when the browser refuses the write', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const token = await signIn();
    full = true;
    const response = await log(token, 'N-DAY91', { actionCode: 'NO_ACTION' });

    expect([response.status, errorCode(response.body)]).toEqual([500, 'INTERNAL']);
    expect(stored()).toEqual([]);
    expect((await detail('N-DAY91')).history).toEqual([]);
  });

  it('keeps the events of two tabs that share one browser storage', async () => {
    const token = await signIn();
    await log(token, 'N-DAY91', { actionCode: 'UNDER_REVIEW' });
    // A second mock on the same storage stands for another tab.
    const secondTab = createMock({
      storage: mock.storage(),
      clock: createClock(() => 0),
      policy: loadPolicy(),
      seed,
    });
    const [handler] = secondTab.handlers.filter((entry) =>
      String((entry as unknown as { info: { header: string } }).info.header).includes('actions'),
    );
    const request = new Request(`http://localhost/api/vehicles/${idOf('N-DAY91')}/actions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': token },
      body: JSON.stringify({ actionCode: 'NO_ACTION' }),
    });
    const result = await handler?.run({ request, requestId: 'second-tab' });

    expect(result?.response?.status).toBe(201);
    const { history } = await detail('N-DAY91');
    expect(history.map((event) => event.actionCode)).toEqual(['NO_ACTION', 'UNDER_REVIEW']);
  });
});
