// The environment variables of docs/system-design.md §7. No default is used.
import { z } from 'zod';

const databaseSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

const address = z.union([z.ipv4(), z.ipv6(), z.cidrv4(), z.cidrv6()]);

const apiSchema = databaseSchema.extend({
  APP_ENV: z.enum(['development', 'test', 'production']),
  PORT: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().min(1).max(65535)),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']),
  SESSION_SECRET: z.string().min(32),
  // Optional: the address to listen on. This machine only, unless a container says so.
  // Not `HOST`, which many shells set to something else.
  API_HOST: z.union([z.ipv4(), z.ipv6()]).default('127.0.0.1'),
  COOKIE_SECURE: z.enum(['true', 'false']).transform((value) => value === 'true'),
  // Optional: addresses or ranges, separated by commas. Empty means none.
  TRUSTED_PROXY: z
    .string()
    .optional()
    .transform((value) =>
      (value ?? '')
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean),
    )
    // One problem for the whole setting, so that its name is what is reported.
    .refine(
      (entries) => entries.every((entry) => address.safeParse(entry).success),
      'must be addresses or ranges, separated by commas',
    )
    .transform((entries) => entries.join(',') || undefined),
});

type Environment = Record<string, string | undefined>;

/** Fails with one line per problem, naming the setting and never printing its value. */
function load<T>(schema: z.ZodType<T>, env: Environment): T {
  const result = schema.safeParse(env);
  if (result.success) return result.data;
  const lines = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid settings:\n${lines.join('\n')}`);
}

export const loadDatabaseSettings = (env: Environment) => load(databaseSchema, env);
export type Settings = z.infer<typeof apiSchema>;
export const loadSettings = (env: Environment) => load(apiSchema, env);
