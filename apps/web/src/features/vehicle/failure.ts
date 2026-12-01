import type { ErrorCode } from '@inventory/contracts';
import { ApiError } from '../../shared/api';

const UNKNOWN =
  'The action may or may not have been saved. Check the history before trying again.';

const REFUSED: Partial<Record<ErrorCode, string>> = {
  VEHICLE_NOT_AGING: 'Not saved. This vehicle is no longer aging.',
  INVALID_ACTION_CODE: 'Not saved. This action can no longer be logged. Choose another.',
  CSRF: 'Not saved. Reload the page and try again.',
};

/** Only a refusal the server named says that nothing was saved. */
export function failureMessage(error: unknown): string {
  if (!(error instanceof ApiError) || !error.code || error.code === 'INTERNAL') return UNKNOWN;
  return REFUSED[error.code] ?? 'Not saved. Try again.';
}
