import { z } from 'zod';

export const loginRequestSchema = z.strictObject({
  loginIdentifier: z.string().min(1),
  password: z.string().min(1),
});

export const userSchema = z.object({
  id: z.uuid(),
  loginIdentifier: z.string(),
  displayName: z.string(),
});

// A zone the formatter cannot read would stop every screen that shows a time.
const timeZone = z.string().refine((value) => {
  try {
    return Boolean(new Intl.DateTimeFormat('en-US', { timeZone: value }));
  } catch {
    return false;
  }
}, 'must be a time zone name');

export const storeSchema = z.object({ id: z.uuid(), name: z.string(), timezone: timeZone });

export const loginResponseSchema = z.object({ user: userSchema, store: storeSchema });

export const meSchema = loginResponseSchema.extend({ csrfToken: z.string().min(1) });

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
export type Me = z.infer<typeof meSchema>;
