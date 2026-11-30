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

export const storeSchema = z.object({ id: z.uuid(), name: z.string(), timezone: z.string() });

export const loginResponseSchema = z.object({ user: userSchema, store: storeSchema });

export const meSchema = loginResponseSchema.extend({ csrfToken: z.string().min(1) });

export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;
export type Me = z.infer<typeof meSchema>;
