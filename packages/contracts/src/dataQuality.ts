import { z } from 'zod';
import { dqCodeSchema, vehicleSchema } from './inventory';

export const dataQualitySchema = z.object({
  vehicles: z.array(
    vehicleSchema
      .pick({ id: true, stockNumber: true, vin: true, make: true, model: true, status: true })
      .extend({ dqCodes: z.array(dqCodeSchema).min(1), rawRow: z.string() }),
  ),
  importExceptions: z.array(
    z.object({
      id: z.uuid(),
      reason: z.enum(['UNPARSEABLE_ROW', 'STORE_MISMATCH']),
      // null for STORE_MISMATCH: the row is another store's data (BR-43).
      rawRow: z.string().nullable(),
    }),
  ),
});

export type DataQuality = z.infer<typeof dataQualitySchema>;
