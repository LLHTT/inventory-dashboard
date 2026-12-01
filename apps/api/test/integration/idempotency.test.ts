// A retried save creates no second event (docs/backend-plan.md §5).
import { errorEnvelopeSchema, logActionResponseSchema } from '@inventory/contracts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadPolicy } from '../../src/shared/config/policy';
import { signedIn, storedEvents, type SignedIn } from './support/actions';
import { B, type ApiOptions, type Manager } from './support/api';
import { openTestDatabase, type TestDatabase } from './support/database';
import { loadFixture } from './support/fixtures';

let db: TestDatabase;
const open: SignedIn[] = [];
beforeAll(async () => {
  db = await openTestDatabase();
});
beforeEach(() =>
  loadFixture(db, {
    north: [
      { stock: 'OLD', since: 100 },
      { stock: 'OTHER', since: 100 },
    ],
  }),
);
afterEach(async () => {
  for (const manager of open.splice(0)) await manager.close();
});
afterAll(() => db.close());

async function manager(options: ApiOptions = {}, who?: Manager) {
  const session = await signedIn(db, options, who);
  open.push(session);
  return session;
}

const KEY = { 'idempotency-key': 'submission-0001' };
const body = { actionCode: 'UNDER_REVIEW', note: 'Look again.' };
const saved = (response: { statusCode: number; json: () => unknown }) => {
  expect(response.statusCode).toBe(201);
  return logActionResponseSchema.parse(response.json());
};

describe('the idempotency key', () => {
  it('answers a repeated submission with the first event', async () => {
    const user = await manager();
    const id = await user.idOf('OLD');
    const first = saved(await user.post(id, body, KEY));

    const again = saved(await user.post(id, body, KEY));

    expect(again).toEqual(first);
    expect(await storedEvents(db)).toHaveLength(1);
  });

  it('answers it also when the vehicle no longer ages and the code is retired', async () => {
    const user = await manager();
    const id = await user.idOf('OLD');
    const first = saved(await user.post(id, body, KEY));
    const policy = loadPolicy();
    const later = await manager({
      policy: {
        ...policy,
        aging_threshold_days: 1000,
        actions: policy.actions.map((action) => ({ ...action, active: false })),
      },
    });

    const again = saved(await later.post(id, body, KEY));

    expect(again.event.id).toBe(first.event.id);
    expect(await storedEvents(db)).toHaveLength(1);
  });

  it('treats a blank note and no note as the same content', async () => {
    const user = await manager();
    const id = await user.idOf('OLD');
    const first = saved(await user.post(id, { actionCode: 'NO_ACTION' }, KEY));

    const again = saved(await user.post(id, { actionCode: 'NO_ACTION', note: ' ' }, KEY));

    expect(again.event.id).toBe(first.event.id);
  });

  it.each<[string, string, object]>([
    ['another action', 'OLD', { ...body, actionCode: 'NO_ACTION' }],
    ['another note', 'OLD', { ...body, note: 'Other.' }],
    ['no note', 'OLD', { actionCode: body.actionCode }],
    ['another vehicle', 'OTHER', body],
    ['an unconfigured action', 'OLD', { ...body, actionCode: 'SCRAP' }],
  ])('refuses the key with %s, and creates nothing', async (_, stock, other) => {
    const user = await manager();
    saved(await user.post(await user.idOf('OLD'), body, KEY));

    const response = await user.post(await user.idOf(stock), other, KEY);

    expect(response.statusCode).toBe(409);
    expect(errorEnvelopeSchema.parse(response.json()).error.code).toBe(
      'IDEMPOTENCY_CONFLICT',
    );
    expect(await storedEvents(db)).toHaveLength(1);
  });

  it('AC-23: answers NOT_FOUND, and logs it, for a used key on another store’s vehicle', async () => {
    await loadFixture(db, {
      north: [{ stock: 'OLD', since: 100 }],
      harbor: [{ stock: 'H', since: 100 }],
    });
    const north = await manager();
    const harbor = await manager({}, B);
    saved(await north.post(await north.idOf('OLD'), body, KEY));

    const response = await north.post(await harbor.idOf('H'), body, KEY);

    expect(response.statusCode).toBe(404);
    expect(
      north.api.logLines().filter((line) => line.event === 'authz.cross_store_denied'),
    ).toHaveLength(1);
    expect(await storedEvents(db)).toHaveLength(1);
  });

  it('creates one event for requests that arrive at once', async () => {
    const user = await manager();
    const id = await user.idOf('OLD');

    const responses = await Promise.all(
      Array.from({ length: 8 }, () => user.post(id, body, KEY)),
    );

    const ids = new Set(responses.map((response) => saved(response).event.id));
    expect(ids.size).toBe(1);
    expect(await storedEvents(db)).toHaveLength(1);
  });

  it('is held by the database, for each user', async () => {
    const user = await manager();
    saved(await user.post(await user.idOf('OLD'), body, KEY));

    await expect(
      db.pool.query(
        `insert into action_event
         select gen_random_uuid(), store_id, vehicle_id, user_id, action_code, note,
                created_at, in_stock_since_at_event, days_in_stock_at_event,
                threshold_at_event, idempotency_key
           from action_event`,
      ),
    ).rejects.toMatchObject({ constraint: 'action_event_user_key' });
  });

  it('is each user’s own', async () => {
    await loadFixture(db, {
      north: [{ stock: 'OLD', since: 100 }],
      harbor: [{ stock: 'H', since: 100 }],
    });
    const north = await manager();
    const harbor = await manager({}, B);
    saved(await north.post(await north.idOf('OLD'), body, KEY));

    saved(await harbor.post(await harbor.idOf('H'), body, KEY));

    expect(await storedEvents(db)).toHaveLength(2);
  });

  it('is optional: without it, each request creates an event', async () => {
    const user = await manager();
    const id = await user.idOf('OLD');

    saved(await user.post(id, body));
    saved(await user.post(id, body));

    expect(await storedEvents(db)).toHaveLength(2);
  });

  it.each(['', 'short', 'has space in it', 'x'.repeat(129), 'semi;colon-key'])(
    'refuses the malformed key %j',
    async (key) => {
      const user = await manager();

      const response = await user.post(await user.idOf('OLD'), body, {
        'idempotency-key': key,
      });

      expect(response.statusCode).toBe(422);
      expect(await storedEvents(db)).toEqual([]);
    },
  );
});
