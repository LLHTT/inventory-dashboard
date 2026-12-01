import { z } from 'zod';
import { currentActionSchema, vehicleSchema } from './inventory';

export const NOTE_LIMIT = 1000;

/**
 * Optional request header of logging an action. A user's key names one submission: sent
 * again with the same content, it returns the event already saved.
 */
export const IDEMPOTENCY_HEADER = 'idempotency-key';
export const idempotencyKeySchema = z.string().regex(/^[\w-]{8,128}$/);

export const actionEventSchema = z.object({
  id: z.uuid(),
  actionCode: z.string(),
  label: z.string(),
  note: z.string().nullable(),
  userName: z.string(),
  createdAt: z.iso.datetime(),
  /** Dated before the current entry date (AR-05). */
  previousStay: z.boolean(),
});

export const vehicleDetailSchema = z.object({
  vehicle: vehicleSchema,
  sourceStatus: z.string().nullable(),
  /** Newest first. */
  history: z.array(actionEventSchema),
  canLogAction: z.boolean(),
});

/** Whether the code can be logged is a rule of the server, not of this shape. */
export const logActionRequestSchema = z.strictObject({
  actionCode: z.string(),
  note: z
    .string()
    .max(NOTE_LIMIT)
    // Neither can be stored as sent: a zero byte, or half of a two-part character.
    .refine((note) => !note.includes('\0') && !/\p{Cs}/u.test(note), 'holds an invalid character')
    .optional(),
});

export const logActionResponseSchema = z.object({
  event: actionEventSchema,
  currentAction: currentActionSchema,
});

export type ActionEvent = z.infer<typeof actionEventSchema>;
export type VehicleDetail = z.infer<typeof vehicleDetailSchema>;
export type LogActionRequest = z.infer<typeof logActionRequestSchema>;
export type LogActionResponse = z.infer<typeof logActionResponseSchema>;
