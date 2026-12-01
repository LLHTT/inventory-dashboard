import { z } from 'zod';

const text = z.string().refine((value) => value.trim().length > 0, 'must not be blank');

const actionSchema = z.strictObject({
  code: text,
  label: text,
  definition: text,
  active: z.boolean(),
});

// A tag the formatter cannot read would stop every screen that shows a figure.
const locale = text.refine((value) => {
  try {
    return Intl.getCanonicalLocales(value).length === 1;
  } catch {
    return false;
  }
}, 'must be a language tag, such as en-US');

/** config/app.config.json. Every key is required and nothing has a default. */
export const policyConfigSchema = z.strictObject({
  aging_threshold_days: z.int().min(0),
  actions: z
    .array(actionSchema)
    .min(1)
    .refine(
      (actions) => new Set(actions.map((action) => action.code)).size === actions.length,
      'action codes must be unique',
    ),
  source_status_mapping: z.record(text, z.enum(['in_stock', 'in_transit', 'sold'])),
  source_date_formats: z.array(z.enum(['iso-date', 'iso-datetime'])).min(1),
  currency: z.string().regex(/^[A-Z]{3}$/, 'must be a three-letter currency code'),
  display_format: z.strictObject({ locale }),
});

/** What the app reads from GET /config. Active actions only. */
export const configSchema = z.object({
  agingThresholdDays: z.int().min(0),
  actions: z.array(z.object({ code: z.string(), label: z.string(), definition: z.string() })),
  currency: z.string(),
  locale: z.string(),
});

export type PolicyConfig = z.infer<typeof policyConfigSchema>;
export type Config = z.infer<typeof configSchema>;
