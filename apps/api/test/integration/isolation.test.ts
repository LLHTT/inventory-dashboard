// AC-22 and store isolation (constitution V), for every protected route.
import { errorEnvelopeSchema } from '@inventory/contracts';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { isolationCases, type IsolationCase } from './isolationCases';
import { A, B, other, startApi, type TestApi } from './support/api';
import { openTestDatabase, type TestDatabase } from './support/database';
import { seedHarness } from './support/seed';

let db: TestDatabase;
let api: TestApi;

beforeAll(async () => {
  db = await openTestDatabase();
});
beforeEach(async () => {
  await db.empty();
  const seed = seedHarness(db.url);
  await seed.load();
  await seed.close();
  api = await startApi(db);
});
afterEach(() => api.close());
afterAll(() => db.close());

const TABLES = ['store', '"user"', 'vehicle', 'action_event', 'activity_event', 'session'];

/** A vehicle of the store that can be actioned. */
async function agingVehicle(storeId?: string): Promise<string> {
  const { rows } = await db.pool.query<{ id: string }>(
    `select id from vehicle
      where status = 'in_stock' and in_stock_since is not null
        and ($1::uuid is null or store_id = $1)
      order by in_stock_since limit 1`,
    [storeId ?? null],
  );
  return rows[0]!.id;
}
const everything = () =>
  Promise.all(
    TABLES.map(
      async (table) => (await db.pool.query(`select * from ${table} order by 1`)).rows,
    ),
  );

/** What only the rows of one store hold. */
async function recordsOf(storeId: string): Promise<string[]> {
  const { rows } = await db.pool.query<{ id: string; text: string }>(
    `select id::text, raw_row #>> '{}' as text from vehicle where store_id = $1
     union all
     select id::text, raw_row #>> '{}' from import_exception where store_id = $1`,
    [storeId],
  );
  expect(rows.length).toBeGreaterThan(0);
  return rows.flatMap((row) => [row.id, row.text]);
}

/** The makes and models that only the first store lists: all that facets could leak. */
async function namesOnlyOf(storeId: string, otherId: string): Promise<string[]> {
  // The other store may answer any name of its own, in whatever status.
  const { rows } = await db.pool.query<{ name: string }>(
    `(select unnest(array[make, model]) as name from vehicle
       where status in ('in_stock', 'in_transit') and store_id = $1)
     except
     (select unnest(array[make, model]) from vehicle where store_id = $2)`,
    [storeId, otherId],
  );
  const names = rows.flatMap((row) => row.name ?? []);
  expect(names.length).toBeGreaterThan(0);
  return names.map((name) => `"${name}"`);
}

const send = async (
  { method, url, body }: IsolationCase,
  session: { cookie?: string; token?: string; store?: { id: string } } = {},
) =>
  api.app.inject({
    method,
    url: url.replace(':id', await agingVehicle(session.store?.id)),
    payload: body,
    cookies: session.cookie ? { sid: session.cookie } : undefined,
    headers: session.token ? { 'x-csrf-token': session.token } : {},
  });

const refusal = (response: { statusCode: number; json: () => unknown }) => {
  const { error } = errorEnvelopeSchema.strict().parse(response.json());
  return [response.statusCode, error.code];
};

describe.each(isolationCases)('$route', (request) => {
  it('AC-22: returns no data and writes nothing without a session', async () => {
    const before = await everything();

    const response = await send(request);

    expect(refusal(response)).toEqual([401, 'UNAUTHENTICATED']);
    expect(await everything()).toEqual(before);
  });

  it('AC-22: returns no data and writes nothing after sign-out', async () => {
    const session = await api.signIn(A);
    await send(isolationCases[0]!, session);
    const before = await everything();

    const response = await send(request, session);

    expect(refusal(response)).toEqual([401, 'UNAUTHENTICATED']);
    expect(await everything()).toEqual(before);
  });

  it.each([A, B] as const)('shows %s nothing of the other store', async (manager) => {
    const foreign = await api.signIn(other(manager));
    const own = await api.signIn(manager);

    const records = [
      ...(await recordsOf(foreign.store.id)),
      ...(await namesOnlyOf(foreign.store.id, own.store.id)),
    ];

    const response = await send(request, own);

    expect(response.statusCode).toBe(request.status);
    for (const marker of [
      ...records,
      foreign.store.id,
      foreign.store.name,
      foreign.user.id,
      foreign.user.displayName,
      foreign.user.loginIdentifier,
    ]) {
      expect(response.body).not.toContain(marker);
    }
  });
});

describe('a store named by the caller', () => {
  it.each(['storeId', 'store_id', 'store'])('is refused as %s on the list', async (name) => {
    const foreign = await api.signIn(B);
    const own = await api.signIn(A);

    const response = await api.app.inject({
      url: `/api/inventory?${name}=${foreign.store.id}`,
      cookies: { sid: own.cookie },
    });

    expect(refusal(response)).toEqual([422, 'VALIDATION']);
  });
});

describe('the anti-forgery token', () => {
  const logout = isolationCases[0]!;
  const signedIn = async (cookie: string) =>
    (await api.app.inject({ url: '/api/auth/me', cookies: { sid: cookie } })).statusCode;

  it.each([
    ['without a token', () => undefined],
    ['with a made-up token', () => 'made-up'],
    ['with the token of another session', (foreign: string) => foreign],
  ])('refuses a write %s and changes nothing', async (_, token) => {
    const foreign = await api.signIn(B);
    const own = await api.signIn(A);

    const response = await send(logout, { cookie: own.cookie, token: token(foreign.token) });

    expect(refusal(response)).toEqual([403, 'CSRF']);
    expect(await signedIn(own.cookie)).toBe(200);
  });

  const unreadable = (cookie?: string) =>
    api.app.inject({
      method: 'POST',
      url: logout.url,
      payload: '{',
      headers: { 'content-type': 'application/json' },
      cookies: cookie ? { sid: cookie } : undefined,
    });

  it('is checked after the session and before the input', async () => {
    const { cookie } = await api.signIn(A);

    expect(refusal(await unreadable())).toEqual([401, 'UNAUTHENTICATED']);
    expect(refusal(await unreadable(cookie))).toEqual([403, 'CSRF']);
  });

  it('is not taken from the body', async () => {
    const own = await api.signIn(A);

    const response = await api.app.inject({
      method: 'POST',
      url: logout.url,
      payload: { _csrf: own.token },
      cookies: { sid: own.cookie },
    });

    expect(refusal(response)).toEqual([403, 'CSRF']);
  });
});
