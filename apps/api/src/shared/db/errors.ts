/**
 * What went wrong, for the command line. A query error of Drizzle repeats the statement
 * and its values, so only the driver's own message is used.
 */
export function describeError(error: unknown): string {
  let current = error;
  while (current instanceof Error && current.cause instanceof Error) current = current.cause;
  if (current instanceof AggregateError) return current.errors.map(describeError).join('; ');
  if (!(current instanceof Error)) return String(current);
  // 42P01: a table does not exist.
  const missing = 'code' in current && current.code === '42P01';
  return missing ? `${current.message}. Run: pnpm --filter api db:migrate` : current.message;
}
