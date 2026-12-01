// A signed-in manager on a fixture, who views vehicles and logs actions.
import {
  inventoryPageSchema,
  logActionResponseSchema,
  vehicleDetailSchema,
} from '@inventory/contracts';
import { A, startApi, type ApiOptions, type Manager, type TestApi } from './api';
import type { TestDatabase } from './database';
import { LOADED_AT } from './seed';

/** Starts at the load instant and moves a second with each reading, so events have an order. */
export function tickingClock() {
  let ticks = 0;
  return { now: () => new Date(LOADED_AT.getTime() + 1000 * ++ticks) };
}

export async function signedIn(
  database: TestDatabase,
  options: ApiOptions = {},
  manager: Manager = A,
) {
  const api: TestApi = await startApi(database, undefined, {
    clock: tickingClock(),
    ...options,
  });
  const session = await api.signIn(manager);
  const cookies = { sid: session.cookie };
  const get = (url: string) => api.app.inject({ url, cookies });
  const post = (id: string, payload: object, headers: Record<string, string> = {}) =>
    api.app.inject({
      method: 'POST',
      url: `/api/vehicles/${id}/actions`,
      cookies,
      payload,
      headers: { 'x-csrf-token': session.token, ...headers },
    });

  return {
    api,
    session,
    get,
    post,
    async idOf(stock: string) {
      const { rows } = await database.pool.query<{ id: string }>(
        'select id from vehicle where stock_number = $1 and store_id = $2',
        [stock, session.store.id],
      );
      const [row] = rows;
      if (!row || rows.length > 1) throw new Error(`Not one vehicle "${stock}".`);
      return row.id;
    },
    async view(id: string) {
      const response = await get(`/api/vehicles/${id}`);
      if (response.statusCode !== 200) throw new Error(response.body);
      return vehicleDetailSchema.parse(response.json());
    },
    async log(id: string, actionCode: string, note?: string) {
      const response = await post(id, { actionCode, note });
      if (response.statusCode !== 201) throw new Error(response.body);
      return logActionResponseSchema.parse(response.json());
    },
    async list() {
      return inventoryPageSchema.parse((await get('/api/inventory')).json());
    },
    close: () => api.close(),
  };
}

export type SignedIn = Awaited<ReturnType<typeof signedIn>>;

export const storedEvents = async (database: TestDatabase) =>
  (await database.pool.query('select * from action_event order by created_at, id')).rows;
