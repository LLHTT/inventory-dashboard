import { DrizzleQueryError } from 'drizzle-orm';

/**
 * What went wrong, for the command line. A query error of Drizzle repeats the statement
 * and its values, so the driver's own message replaces it. Any other message is kept.
 */
export function describeError(error: unknown): string {
  if (error instanceof DrizzleQueryError) {
    return error.cause ? describeError(error.cause) : 'A database query failed.';
  }
  if (error instanceof AggregateError) return error.errors.map(describeError).join('; ');
  if (!(error instanceof Error)) return String(error);
  // 42P01: a table does not exist.
  const missing = 'code' in error && error.code === '42P01';
  return missing ? `${error.message}. Run: pnpm --filter api db:migrate` : error.message;
}
