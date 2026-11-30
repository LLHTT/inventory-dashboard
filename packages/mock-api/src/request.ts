import type { ZodType } from 'zod';
import { MockError } from './errors';

export function parseInput<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new MockError('VALIDATION');
  return result.data;
}

export async function readBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    throw new MockError('VALIDATION');
  }
  const body: unknown = await request.json().catch(() => {
    throw new MockError('VALIDATION');
  });
  return parseInput(schema, body);
}

/** Each parameter once; a repeated one is refused rather than silently dropped. */
export function readQuery<T>(request: Request, schema: ZodType<T>): T {
  const entries = [...new URL(request.url).searchParams];
  if (new Set(entries.map(([key]) => key)).size !== entries.length) {
    throw new MockError('VALIDATION');
  }
  return parseInput(schema, Object.fromEntries(entries));
}
