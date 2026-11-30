import { errorEnvelopeSchema, type ErrorCode } from '@inventory/contracts';
import type { ZodType } from 'zod';

export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly status: number | undefined;
  readonly code: ErrorCode | undefined;

  constructor(message: string, status?: number, code?: ErrorCode) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** The only network call in the app. Returns data only if it matches the contract. */
export async function apiGet<T>(path: `/${string}`, schema: ZodType<T>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(new URL(`/api${path}`, window.location.origin), {
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError('The request did not reach the server.');
  }

  const body: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const envelope = errorEnvelopeSchema.safeParse(body);
    throw new ApiError(
      envelope.data?.error.message ?? 'The request failed.',
      response.status,
      envelope.data?.error.code,
    );
  }

  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError('The response did not match the contract.', response.status);
  }
  return result.data;
}
