// The policy of config/app.config.json (constitution VI), checked before any use.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { policyConfigSchema, type PolicyConfig } from '@inventory/contracts';

const POLICY_FILE = fileURLToPath(
  new URL('../../../../../config/app.config.json', import.meta.url),
);

/** Fails with one line per problem, naming the key. No default is used. */
export function parsePolicy(input: unknown): PolicyConfig {
  const result = policyConfigSchema.safeParse(input);
  if (result.success) return result.data;
  const lines = result.error.issues.map((issue) => {
    const unknownKeys = issue.code === 'unrecognized_keys' ? issue.keys : [];
    const key = [...issue.path, ...unknownKeys].join('.') || '(file)';
    return `config/app.config.json ${key}: ${issue.message}`;
  });
  throw new Error(`Invalid policy:\n${lines.join('\n')}`);
}

export function loadPolicy(file: string = POLICY_FILE) {
  let input: unknown;
  try {
    input = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`Policy file ${file}: ${(error as Error).message}`, { cause: error });
  }
  return parsePolicy(input);
}
