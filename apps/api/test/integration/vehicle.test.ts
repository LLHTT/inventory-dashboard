import { errorEnvelopeSchema, NOTE_LIMIT } from '@inventory/contracts';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { loadPolicy } from '../../src/shared/config/policy';
import { signedIn, storedEvents, type SignedIn } from './support/actions';
import { A, B, type ApiOptions, type Manager } from './support/api';
import { openTestDatabase, type TestDatabase } from './support/database';
import { daysAgo, loadFixture, type Fixture } from './support/fixtures';

let db: TestDatabase;
const open: SignedIn[] = [];
beforeAll(async () => {
  db = await openTestDatabase();
});
afterEach(async () => {
  for (const manager of open.splice(0)) await manager.close();
});
afterAll(() => db.close());

async function manager(options: ApiOptions = {}, who: Manager = A) {
  const session = await signedIn(db, options, who);
  open.push(session);
  return session;
}

async function start(fixture: Fixture, options: ApiOptions = {}) {
  await loadFixture(db, fixture);
  return manager(options);
}

const event = (stockNumber: string, actionCode: string, before: number, stayBegan: number) => ({
  storeCode: 'north',
  loginIdentifier: A,
  stockNumber,
  actionCode,
  note: `Note of ${actionCode}`,
  createdAt: `${daysAgo(before)}T15:00:00.000Z`,
  inStockSinceAtEvent: daysAgo(stayBegan),
  daysInStockAtEvent: stayBegan - before,
  thresholdAtEvent: 90,
});

const refusal = (response: { statusCode: number; json: () => unknown }) => [
  response.statusCode,
  errorEnvelopeSchema.parse(response.json()).error.code,
];

const retired = (code: string) => {
  const policy = loadPolicy();
  return {
    ...policy,
    actions: policy.actions.map((action) => ({ ...action, active: action.code !== code })),
  };
};

describe('viewing a vehicle', () => {
  it('shows the vehicle with its source status and whether it can be actioned', async () => {
    const user = await start({
      north: [{ stock: 'OLD', since: 100, status: 'on hold', price: '100' }],
    });

    const detail = await user.view(await user.idOf('OLD'));

    expect(detail).toMatchObject({
      vehicle: {
        stockNumber: 'OLD',
        status: 'in_stock',
        daysInStock: 100,
        isAging: true,
        listPrice: 100,
        currentAction: null,
      },
      sourceStatus: 'on hold',
      history: [],
      canLogAction: true,
    });
  });

  it('AC-08: keeps an event of a previous stay, which is not current, also after a new one', async () => {
    const user = await start({
      north: [{ stock: 'BACK', since: 100 }],
      events: [event('BACK', 'WHOLESALE_CANDIDATE', 200, 320)],
    });
    const id = await user.idOf('BACK');

    const before = await user.view(id);
    await user.log(id, 'UNDER_REVIEW');
    const after = await user.view(id);

    expect(before.vehicle.currentAction).toBeNull();
    expect(before.history).toMatchObject([{ previousStay: true }]);
    expect(after.vehicle.currentAction?.code).toBe('UNDER_REVIEW');
    expect(after.history.map((entry) => [entry.actionCode, entry.previousStay])).toEqual([
      ['UNDER_REVIEW', false],
      ['WHOLESALE_CANDIDATE', true],
    ]);
  });

  it('AC-27: shows every event of a listed vehicle that is not aging, and keeps a sold one', async () => {
    const user = await start({
      north: [
        { stock: 'FRESH', since: 30 },
        { stock: 'SOLD', since: 140, status: 'sold' },
      ],
      events: [
        event('FRESH', 'UNDER_REVIEW', 20, 30),
        event('FRESH', 'PROMOTION_MARKETING_PUSH', 5, 30),
        event('SOLD', 'WHOLESALE_CANDIDATE', 15, 140),
      ],
    });

    const detail = await user.view(await user.idOf('FRESH'));

    expect(detail.canLogAction).toBe(false);
    expect(detail.history).toEqual(
      [
        ['PROMOTION_MARKETING_PUSH', 'Promotion/Marketing Push', 5],
        ['UNDER_REVIEW', 'Under Review', 20],
      ].map(([actionCode, label, before]) => ({
        id: expect.any(String),
        actionCode,
        label,
        note: `Note of ${actionCode}`,
        userName: 'Alex Morgan',
        createdAt: `${daysAgo(before as number)}T15:00:00.000Z`,
        previousStay: false,
      })),
    );
    expect(await storedEvents(db)).toHaveLength(3);
  });

  it('AC-29: labels an event of a retired code, which cannot be logged', async () => {
    const user = await start(
      {
        north: [{ stock: 'OLD', since: 100 }],
        events: [event('OLD', 'WHOLESALE_CANDIDATE', 5, 100)],
      },
      { policy: retired('WHOLESALE_CANDIDATE') },
    );
    const id = await user.idOf('OLD');

    const detail = await user.view(id);
    const config = (await user.get('/api/config')).json() as { actions: { code: string }[] };
    const response = await user.post(id, { actionCode: 'WHOLESALE_CANDIDATE' });

    expect(detail.history[0]?.label).toBe('Wholesale Candidate');
    expect(config.actions.map((action) => action.code)).not.toContain('WHOLESALE_CANDIDATE');
    expect(refusal(response)).toEqual([422, 'INVALID_ACTION_CODE']);
    expect(await storedEvents(db)).toHaveLength(1);
  });

  it.each(['unknown', '10000000-0000-4000-8000-00000000ffff', '1'.repeat(500)])(
    'answers NOT_FOUND for the ID %s',
    async (id) => {
      const user = await start({ north: [{ stock: 'A' }] });

      expect(refusal(await user.get(`/api/vehicles/${id}`))).toEqual([404, 'NOT_FOUND']);
      expect(refusal(await user.post(id, { actionCode: 'NO_ACTION' }))).toEqual([
        404,
        'NOT_FOUND',
      ]);
    },
  );
});

describe('logging an action', () => {
  const oldVehicle = { north: [{ stock: 'OLD', since: 100 }] };

  it.each<[string, object]>([
    ['a code that is not configured', { actionCode: 'SCRAP' }],
    ['an empty code', { actionCode: '' }],
    ['only a note', { note: 'Sell it.' }],
  ])('AC-24: rejects %s and creates no event', async (_, body) => {
    const user = await start(oldVehicle);

    const response = await user.post(await user.idOf('OLD'), body);

    expect(response.statusCode).toBe(422);
    expect(await storedEvents(db)).toEqual([]);
  });

  it('AC-25: rejects a vehicle that is not aging, one in transit and a sold one', async () => {
    const user = await start({
      north: [
        { stock: 'FRESH', since: 90 },
        { stock: 'TRANSIT', since: 200, status: 'in transit' },
        { stock: 'SOLD', since: 200, status: 'sold' },
        { stock: 'NODATE', since: '' },
      ],
    });

    for (const stock of ['FRESH', 'TRANSIT', 'SOLD', 'NODATE']) {
      const response = await user.post(await user.idOf(stock), { actionCode: 'NO_ACTION' });

      expect(refusal(response)).toEqual([409, 'VEHICLE_NOT_AGING']);
    }
    expect(await storedEvents(db)).toEqual([]);
  });

  it('checks the code before the vehicle', async () => {
    const user = await start(oldVehicle);

    const response = await user.post('unknown', { actionCode: 'SCRAP' });

    expect(refusal(response)).toEqual([422, 'INVALID_ACTION_CODE']);
  });

  it('AC-26: adds an event, leaves the first unchanged and makes the new one current', async () => {
    const user = await start(oldVehicle);
    const id = await user.idOf('OLD');
    await user.log(id, 'UNDER_REVIEW', 'First look.');
    const [first] = await storedEvents(db);

    const saved = await user.log(id, 'PRICE_REDUCTION_PLANNED');

    const events = await storedEvents(db);
    expect(events).toHaveLength(2);
    expect(events[0]).toEqual(first);
    expect(saved.currentAction).toEqual({
      code: 'PRICE_REDUCTION_PLANNED',
      label: 'Price Reduction Planned',
    });
    expect((await user.view(id)).vehicle.currentAction).toEqual(saved.currentAction);
  });

  it.each(['TRANSFER_TO_ANOTHER_STORE', 'PRICE_REDUCTION_PLANNED'])(
    'AC-28: accepts %s with only the code and changes nothing else',
    async (actionCode) => {
      const user = await start(oldVehicle);
      const others = () =>
        Promise.all(
          ['store', 'vehicle', 'sync_run', 'baseline_snapshot', 'import_exception'].map(
            async (table) => (await db.pool.query(`select * from ${table} order by 1`)).rows,
          ),
        );
      const before = await others();

      const saved = await user.log(await user.idOf('OLD'), actionCode);

      expect(saved.event).toMatchObject({ actionCode, note: null });
      expect(await others()).toEqual(before);
      expect(await storedEvents(db)).toHaveLength(1);
    },
  );

  it('takes the user and store from the session, and the figures from the server', async () => {
    const user = await start(oldVehicle);
    const id = await user.idOf('OLD');

    const saved = await user.log(id, 'NO_ACTION', '  Keep an eye on it.  ');

    expect(saved.event).toMatchObject({
      note: '  Keep an eye on it.  ',
      userName: 'Alex Morgan',
      previousStay: false,
    });
    expect(await storedEvents(db)).toEqual([
      expect.objectContaining({
        id: saved.event.id,
        vehicle_id: id,
        user_id: user.session.user.id,
        store_id: user.session.store.id,
        action_code: 'NO_ACTION',
        in_stock_since_at_event: expect.anything(),
        days_in_stock_at_event: 100,
        threshold_at_event: 90,
      }),
    ]);
  });

  it('stores a blank note as no note', async () => {
    const user = await start(oldVehicle);

    const saved = await user.log(await user.idOf('OLD'), 'NO_ACTION', '  \n ');

    expect(saved.event.note).toBeNull();
  });

  it.each<[string, object]>([
    ['a field of its own choosing', { actionCode: 'NO_ACTION', userId: 'x' }],
    ['a creation time', { actionCode: 'NO_ACTION', createdAt: '2020-01-01T00:00:00Z' }],
    ['a note that is too long', { actionCode: 'NO_ACTION', note: 'n'.repeat(NOTE_LIMIT + 1) }],
    ['a note with a zero byte', { actionCode: 'NO_ACTION', note: 'a\u0000b' }],
    ['a note with half a character', { actionCode: 'NO_ACTION', note: 'a\ud800b' }],
  ])('rejects %s', async (_, body) => {
    const user = await start(oldVehicle);

    const response = await user.post(await user.idOf('OLD'), body);

    expect(refusal(response)).toEqual([422, 'VALIDATION']);
    expect(await storedEvents(db)).toEqual([]);
  });

  it('AC-31: accepts vehicles with a VIN problem, on that vehicle only', async () => {
    const user = await start({
      north: [
        { stock: 'MISSING', vin: '', since: 100 },
        { stock: 'INVALID', vin: 'SHORT', since: 100 },
        { stock: 'DUP1', vin: 'FIXTUREDUPLICATE1', since: 100 },
        { stock: 'DUP2', vin: 'FIXTUREDUPLICATE1', since: 100 },
      ],
    });

    const logged: string[] = [];
    for (const stock of ['MISSING', 'INVALID', 'DUP1']) {
      const id = await user.idOf(stock);
      await user.log(id, 'UNDER_REVIEW');
      logged.push(id);
    }

    expect((await storedEvents(db)).map((row) => row.vehicle_id)).toEqual(logged);
    expect((await user.view(await user.idOf('DUP2'))).history).toEqual([]);
  });

  it('keeps a note with characters outside the basic plane, also on a retry', async () => {
    const user = await start(oldVehicle);
    const id = await user.idOf('OLD');
    const body = { actionCode: 'NO_ACTION', note: 'Sold? \u{1F697}' };
    const key = { 'idempotency-key': 'submission-0001' };

    const first = await user.post(id, body, key);
    const again = await user.post(id, body, key);

    expect([first.statusCode, again.statusCode]).toEqual([201, 201]);
    expect((await user.view(id)).history[0]?.note).toBe(body.note);
  });

  it('AC-34: keeps the figures of write time when the threshold changes later', async () => {
    const user = await start(oldVehicle);
    const id = await user.idOf('OLD');
    await user.log(id, 'NO_ACTION');
    const written = await storedEvents(db);

    const later = await manager({
      policy: { ...loadPolicy(), aging_threshold_days: 10 },
    });
    await later.view(id);

    expect(written[0]).toMatchObject({ days_in_stock_at_event: 100, threshold_at_event: 90 });
    expect(await storedEvents(db)).toEqual(written);
  });

  it('AC-36: changes the row of the list, and neither the order nor the figures', async () => {
    const user = await start({
      north: [
        { stock: 'OLDEST', since: 200 },
        { stock: 'OLD', since: 100 },
        { stock: 'NEW', since: 5 },
      ],
      events: [event('OLD', 'UNDER_REVIEW', 5, 100)],
    });
    const before = await user.list();

    await user.log(await user.idOf('OLD'), 'PRICE_REDUCTION_PLANNED');
    const after = await user.list();

    expect(after.items.map((item) => item.id)).toEqual(before.items.map((item) => item.id));
    expect(after.kpis).toEqual(before.kpis);
    expect(after.items[1]?.currentAction?.label).toBe('Price Reduction Planned');
  });
});

describe('what no one can do', () => {
  it('AC-30: update or delete an event through the API', async () => {
    const user = await start({ north: [{ stock: 'OLD', since: 100 }] });
    const id = await user.idOf('OLD');
    const { event: saved } = await user.log(id, 'NO_ACTION', 'As written.');
    const before = await storedEvents(db);

    for (const method of ['PUT', 'PATCH', 'DELETE'] as const) {
      for (const url of [
        `/api/vehicles/${id}`,
        `/api/vehicles/${id}/actions`,
        `/api/vehicles/${id}/actions/${saved.id}`,
        `/api/actions/${saved.id}`,
      ]) {
        const response = await user.api.app.inject({
          method,
          url,
          cookies: { sid: user.session.cookie },
          headers: { 'x-csrf-token': user.session.token },
          payload: { note: 'Rewritten.' },
        });

        expect([method, url, response.statusCode]).toEqual([method, url, 404]);
      }
    }
    expect(await storedEvents(db)).toEqual(before);
    await expect(db.pool.query('delete from action_event')).rejects.toThrow('append-only');
  });
});

describe('two stores', () => {
  const vin = 'FIXTURESHARED0001';
  const fixture = {
    north: [{ stock: 'N', vin, since: 100 }],
    harbor: [{ stock: 'H', vin, since: 100 }],
    events: [event('N', 'UNDER_REVIEW', 5, 100)],
  };

  it('AC-09: shows no history of the same VIN in the other store', async () => {
    await loadFixture(db, fixture);
    const other = await manager({}, B);

    const detail = await other.view(await other.idOf('H'));

    expect(detail.history).toEqual([]);
    expect(detail.vehicle.currentAction).toBeNull();
    expect(JSON.stringify(detail)).not.toContain('Alex Morgan');
  });

  it.each<[Manager, Manager, string, string]>([
    [A, B, 'H', 'N'],
    [B, A, 'N', 'H'],
  ])(
    'AC-23: gives %s nothing of %s, and writes nothing there',
    async (own, foreign, foreignStock) => {
      await loadFixture(db, fixture);
      const them = await manager({}, foreign);
      const foreignId = await them.idOf(foreignStock);
      const us = await manager({}, own);
      const before = await storedEvents(db);
      const unknown = '10000000-0000-4000-8000-00000000ffff';
      const body = (text: string) => text.replace(/"requestId":"[^"]+"/, '');

      for (const request of [
        (id: string) => us.get(`/api/vehicles/${id}`),
        (id: string) => us.post(id, { actionCode: 'NO_ACTION' }),
      ]) {
        const theirs = await request(foreignId);

        expect(refusal(theirs)).toEqual([404, 'NOT_FOUND']);
        // Indistinguishable from an ID that no store has.
        expect(body(theirs.body)).toBe(body((await request(unknown)).body));
      }

      expect(await storedEvents(db)).toEqual(before);
      const denied = us.api
        .logLines()
        .filter((line) => line.event === 'authz.cross_store_denied');
      expect(denied).toEqual([
        expect.objectContaining({
          targetStoreId: them.session.store.id,
          storeId: us.session.store.id,
          resource: 'vehicle',
          resourceId: foreignId,
        }),
        expect.objectContaining({ resourceId: foreignId }),
      ]);
    },
  );
});
