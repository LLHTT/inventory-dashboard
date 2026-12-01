import type { ErrorCode, ErrorEnvelope } from '@inventory/contracts';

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

/** Thrown by a route or a hook; becomes the shared error answer. */
export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly code: ErrorCode;

  constructor(code: ErrorCode) {
    super(messages[code]);
    this.code = code;
  }
}

export const errorEnvelope = (
  code: ErrorCode,
  requestId: string,
  message: string = messages[code],
): ErrorEnvelope => ({ error: { code, message, requestId } });
