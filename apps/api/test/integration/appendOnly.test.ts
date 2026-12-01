// Constitution II: the database itself refuses to change a logged event.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { openTestDatabase, type TestDatabase } from './support/database';
import { actionRow, activityRow, insert, insertStore } from './support/records';

let db: TestDatabase;
beforeAll(async () => {
  db = await openTestDatabase();
});
beforeEach(async () => {
  await db.empty();
  const ids = await insertStore(db.pool);
  await insert(db.pool, 'action_event', actionRow(ids, { note: 'as written' }));
  await insert(db.pool, 'activity_event', activityRow(ids));
});
afterAll(() => db.close());

const snapshot = async (table: string) => (await db.pool.query(`select * from ${table}`)).rows;

describe.each([
  ['action_event', "update action_event set note = 'changed'"],
  ['activity_event', "update activity_event set type = 'dashboard_view'"],
])('%s', (table, update) => {
  it.each([
    ['an update', update],
    ['a delete', `delete from ${table}`],
  ])('refuses %s and keeps the record', async (_, statement) => {
    const before = await snapshot(table);

    await expect(db.pool.query(statement)).rejects.toThrow(`${table} is append-only`);

    expect(await snapshot(table)).toEqual(before);
  });
});
