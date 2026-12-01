import { describe, expect, it } from 'vitest';
import { testDatabaseUrl } from '../integration/testDatabase';

describe('the database of the backend tests', () => {
  it('is the Compose test database unless named otherwise', () => {
    expect(testDatabaseUrl({})).toBe(
      'postgres://inventory:inventory@127.0.0.1:5432/inventory_test',
    );
    expect(testDatabaseUrl({ DB_PORT: '6000' })).toContain(':6000/inventory_test');
  });

  it('never follows the address of the development database', () => {
    const DATABASE_URL = 'postgres://inventory:inventory@127.0.0.1:5432/inventory';

    expect(testDatabaseUrl({ DATABASE_URL })).toMatch(/\/inventory_test$/);
  });

  it.each(['inventory', 'inventory_test_copy', ''])('refuses a database named "%s"', (name) => {
    const TEST_DATABASE_URL = `postgres://inventory:inventory@127.0.0.1:5432/${name}`;

    expect(() => testDatabaseUrl({ TEST_DATABASE_URL })).toThrow('_test');
  });
});
