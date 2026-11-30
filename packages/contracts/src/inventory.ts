import { z } from 'zod';

export const PAGE_SIZE = 50;

export const vehicleStatusSchema = z.enum(['in_stock', 'in_transit', 'sold']);
export const vinFlagSchema = z.enum(['valid', 'missing', 'invalid', 'duplicate']);
export const inventoryTypeSchema = z.enum(['new', 'used', 'cpo', 'demo', 'wholesale']);
export const dqCodeSchema = z.enum([
  'MISSING_IN_STOCK_SINCE',
  'INVALID_IN_STOCK_SINCE',
  'MISSING_VIN',
  'INVALID_VIN',
  'DUPLICATE_VIN',
  'MISSING_PRICE',
  'UNKNOWN_STATUS',
  'MISSING_MAKE_MODEL',
  'UNKNOWN_INVENTORY_TYPE',
  'INVALID_MODEL_YEAR',
]);

/** The action of the current stay (AR-04), or null when there is none. */
export const currentActionSchema = z.object({ code: z.string(), label: z.string() }).nullable();

/** Null means the value is missing or unusable. Nothing has a default. */
export const vehicleSchema = z.object({
  id: z.uuid(),
  stockNumber: z.string().nullable(),
  vin: z.string().nullable(),
  vinFlag: vinFlagSchema,
  make: z.string().nullable(),
  model: z.string().nullable(),
  modelYear: z.int().nullable(),
  inventoryType: inventoryTypeSchema.nullable(),
  status: vehicleStatusSchema.nullable(),
  listPrice: z.number().positive().nullable(),
  inStockSince: z.iso.date().nullable(),
  daysInStock: z.int().nullable(),
  isAging: z.boolean(),
  agingStartDate: z.iso.date().nullable(),
  dqCodes: z.array(dqCodeSchema),
  currentAction: currentActionSchema,
});

export const kpisSchema = z.object({
  agingCount: z.int().min(0),
  agingValue: z.number().min(0),
  agingWithoutPriceCount: z.int().min(0),
  averageDaysInStock: z.number().nullable(),
  agingPercent: z.number().min(0).max(100).nullable(),
  noDateCount: z.int().min(0),
});

const wholeNumber = z
  .string()
  .regex(/^\d{1,9}$/, 'must be a whole number')
  .transform(Number);

/** Query text of GET /inventory. Unknown parameters, such as a sort, are refused. */
export const inventoryQuerySchema = z
  .strictObject({
    make: z.string().min(1).optional(),
    model: z.string().min(1).optional(),
    minDays: wholeNumber.optional(),
    maxDays: wholeNumber.optional(),
    page: wholeNumber.pipe(z.number().min(1)).optional(),
  })
  .refine(
    ({ minDays, maxDays }) =>
      minDays === undefined || maxDays === undefined || minDays <= maxDays,
    { message: 'minDays must not be above maxDays', path: ['minDays'] },
  );

export const inventoryPageSchema = z.object({
  items: z.array(vehicleSchema),
  page: z.int().min(1),
  pageSize: z.literal(PAGE_SIZE),
  total: z.int().min(0),
  kpis: kpisSchema,
  lastSyncedAt: z.iso.datetime(),
  synthetic: z.boolean(),
});

export const facetsSchema = z.object({ makes: z.array(z.string()), models: z.array(z.string()) });

export type Vehicle = z.infer<typeof vehicleSchema>;
export type CurrentAction = z.infer<typeof currentActionSchema>;
export type Kpis = z.infer<typeof kpisSchema>;
export type InventoryQuery = z.infer<typeof inventoryQuerySchema>;
export type InventoryPage = z.infer<typeof inventoryPageSchema>;
export type Facets = z.infer<typeof facetsSchema>;
