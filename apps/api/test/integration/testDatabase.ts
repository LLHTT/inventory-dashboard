/**
 * The database of the backend tests. Later phases empty it before each test, so it is
 * never taken from DATABASE_URL and its name must end in _test.
 */
export function testDatabaseUrl(env: Record<string, string | undefined> = process.env): string {
  const url =
    env.TEST_DATABASE_URL ||
    `postgres://inventory:inventory@127.0.0.1:${env.DB_PORT || '5432'}/inventory_test`;
  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must name a database that ends in _test.');
  }
  return url;
}
