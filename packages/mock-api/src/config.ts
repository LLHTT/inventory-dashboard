import { policyConfigSchema, type PolicyConfig } from '@inventory/contracts';
import file from '../../../config/app.config.json';

export const configFile: unknown = file;

/** Fails with one line per problem, naming the key. No default is used. */
export function loadPolicy(input: unknown = configFile): PolicyConfig {
  const result = policyConfigSchema.safeParse(input);
  if (result.success) return result.data;
  const lines = result.error.issues.map((issue) => {
    const unknownKeys = issue.code === 'unrecognized_keys' ? issue.keys : [];
    const key = [...issue.path, ...unknownKeys].join('.') || '(file)';
    return `C-38: config/app.config.json ${key}: ${issue.message}`;
  });
  throw new Error(lines.join('\n'));
}
