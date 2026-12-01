import { configSchema, storeSchema } from '@inventory/contracts';
import { describe, expect, it } from 'vitest';
import { configFile, loadPolicy } from '../src/config';

const valid = () => structuredClone(configFile) as Record<string, unknown>;
const withChange = (change: (file: Record<string, unknown>) => void) => {
  const file = valid();
  change(file);
  return () => loadPolicy(file);
};

describe('what the app accepts from GET /config and /auth/me', () => {
  const config = { agingThresholdDays: 90, actions: [], currency: 'USD', locale: 'en-US' };

  it.each([
    ['locale', 'en_US'],
    ['currency', 'dollars'],
  ])('refuses a %s no formatter can read', (key, value) => {
    expect(configSchema.safeParse(config).success).toBe(true);
    expect(configSchema.safeParse({ ...config, [key]: value }).success).toBe(false);
  });

  it('refuses an unknown time zone', () => {
    const store = { id: '10000000-0000-4000-8000-000000000001', name: 'A' };

    expect(storeSchema.safeParse({ ...store, timezone: 'America/Chicago' }).success).toBe(true);
    expect(storeSchema.safeParse({ ...store, timezone: 'Mars/Base' }).success).toBe(false);
  });
});

describe('policy configuration', () => {
  it('C-38: the real file parses', () => {
    expect(loadPolicy().aging_threshold_days).toEqual(expect.any(Number));
  });

  it.each([
    ['currency', (file) => delete file.currency],
    ['aging_threshold_days', (file) => (file.aging_threshold_days = '90')],
    ['aging_threshold_days', (file) => (file.aging_threshold_days = -1)],
    ['display_format.locale', (file) => (file.display_format = {})],
    ['display_format.locale', (file) => (file.display_format = { locale: 'en_US' })],
    [
      'actions',
      (file) => {
        const actions = file.actions as unknown[];
        file.actions = [...actions, actions[0]];
      },
    ],
    ['surprise', (file) => (file.surprise = true)],
  ] satisfies [string, (file: Record<string, unknown>) => unknown][])(
    'C-38: rejects a bad %s and names it',
    (key, change) => {
      expect(withChange(change)).toThrow(`C-38: config/app.config.json ${key}`);
    },
  );
});
