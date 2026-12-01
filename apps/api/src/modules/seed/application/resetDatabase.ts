// BR-22: empties the database, in development only.
export interface DatabaseReset {
  emptyAll(): Promise<void>;
}

/** Anything but exactly "development", including unset, refuses. */
export function assertDevelopment(environment: string | undefined): void {
  if (environment !== 'development') {
    throw new Error(
      'The reset runs only when APP_ENV is exactly "development", so nothing was changed.',
    );
  }
}

export async function resetDatabase({
  environment,
  database,
}: {
  environment: string | undefined;
  database: DatabaseReset;
}): Promise<void> {
  assertDevelopment(environment);
  await database.emptyAll();
}
