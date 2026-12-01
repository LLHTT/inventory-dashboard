import { healthStatusSchema } from '@inventory/contracts';
import { afterAll, describe, expect, it } from 'vitest';
import { buildServer } from '../../src/app/server';
import { createDatabase } from '../../src/shared/db/client';
import { testDatabaseUrl } from './testDatabase';

const database = createDatabase(testDatabaseUrl(), () => {});
const app = buildServer({ ping: database.ping, logger: false });

afterAll(async () => {
  await app.close();
  await database.close();
});

describe('health with the database', () => {
  it('answers ok without a session', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/health' });

    expect(response.statusCode).toBe(200);
    expect(healthStatusSchema.parse(response.json())).toEqual({ status: 'ok' });
  });
});
