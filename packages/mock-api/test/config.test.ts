import { describe, expect, it } from 'vitest';
import { configFile, loadPolicy } from '../src/config';

const valid = () => structuredClone(configFile) as Record<string, unknown>;
const withChange = (change: (file: Record<string, unknown>) => void) => {
  const file = valid();
  change(file);
  return () => loadPolicy(file);
};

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
