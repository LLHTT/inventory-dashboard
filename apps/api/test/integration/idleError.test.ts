import pg from 'pg';
import { describe, expect, it, onTestFinished } from 'vitest';
import { createDatabase } from '../../src/shared/db/client';
import { testDatabaseUrl } from './testDatabase';

describe('a dropped idle connection', () => {
  it('is reported without the connection, and the database answers again', async () => {
    const url = new URL(testDatabaseUrl());
    url.searchParams.set('application_name', 'idle-error-test');
    let report: (error: Error) => void = () => {};
    const reported = new Promise<Error>((done) => (report = done));
    const database = createDatabase(url.href, (error) => report(error));
    const admin = new pg.Client({ connectionString: testDatabaseUrl() });
    await admin.connect();
    onTestFinished(async () => {
      await admin.end();
      await database.close();
    });
    await database.ping();

    await admin.query(
      `select pg_terminate_backend(pid) from pg_stat_activity
       where application_name = 'idle-error-test'`,
    );
    const error = await reported;

    // The driver attaches the whole client, with its cancel key, which a log would print.
    expect(Object.keys(error)).not.toContain('client');
    expect(error.message).toContain('terminating connection');
    await expect(database.ping()).resolves.toBeUndefined();
  });
});
