import type { ErrorCode, ErrorEnvelope } from '@inventory/contracts';
import { HttpResponse } from 'msw/http';

export const errorStatus: Record<ErrorCode, number> = {
  UNAUTHENTICATED: 401,
  INVALID_CREDENTIALS: 401,
  CSRF: 403,
  NOT_FOUND: 404,
  VEHICLE_NOT_AGING: 409,
  IDEMPOTENCY_CONFLICT: 409,
  VALIDATION: 422,
  INVALID_ACTION_CODE: 422,
  RATE_LIMITED: 429,
  INTERNAL: 500,
};

const messages: Record<ErrorCode, string> = {
  UNAUTHENTICATED: 'Sign in to continue.',
  INVALID_CREDENTIALS: 'The sign-in name or password is wrong.',
  CSRF: 'The request could not be verified.',
  NOT_FOUND: 'Not found.',
  VEHICLE_NOT_AGING: 'An action can be logged only on an aging vehicle.',
  IDEMPOTENCY_CONFLICT: 'This submission was already used for another action.',
  VALIDATION: 'The request is not valid.',
  INVALID_ACTION_CODE: 'This action cannot be logged.',
  RATE_LIMITED: 'Too many sign-in attempts. Try again later.',
  INTERNAL: 'Something went wrong.',
};

/** Thrown by a resolver; becomes the shared error response. */
export class MockError extends Error {
  override readonly name = 'MockError';
  readonly code: ErrorCode;

  constructor(code: ErrorCode) {
    super(messages[code]);
    this.code = code;
  }
}

export function errorResponse(code: ErrorCode, message: string = messages[code]) {
  return HttpResponse.json<ErrorEnvelope>(
    { error: { code, message, requestId: crypto.randomUUID() } },
    { status: errorStatus[code] },
  );
}
