import { z } from 'zod';

// Codes of docs/system-design.md §4.
export const errorCodeSchema = z.enum([
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'CSRF',
  'NOT_FOUND',
  'VEHICLE_NOT_AGING',
  'IDEMPOTENCY_CONFLICT',
  'VALIDATION',
  'INVALID_ACTION_CODE',
  'RATE_LIMITED',
  'INTERNAL',
]);

export const errorEnvelopeSchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    requestId: z.string(),
    details: z.array(z.unknown()).optional(),
  }),
});

export type ErrorCode = z.infer<typeof errorCodeSchema>;
export type ErrorEnvelope = z.infer<typeof errorEnvelopeSchema>;
