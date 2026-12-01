import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadPolicy, parsePolicy } from '../../src/shared/config/policy';

describe('the policy file (constitution VI)', () => {
  it('is read from config/app.config.json', () => {
    const policy = loadPolicy();

    expect(policy.actions.length).toBeGreaterThan(0);
    expect(policy.source_date_formats.length).toBeGreaterThan(0);
  });

  it('names each bad key and uses no default', () => {
    const input = { ...loadPolicy(), aging_threshold_days: -1, currency: undefined };

    expect(() => parsePolicy(input)).toThrow(/aging_threshold_days[\s\S]*currency/);
  });

  it('refuses an unknown key, naming it', () => {
    expect(() => parsePolicy({ ...loadPolicy(), threshold: 90 })).toThrow(/threshold/);
  });

  it('names the file that cannot be read', () => {
    expect(() => loadPolicy('/nonexistent/app.config.json')).toThrow(
      '/nonexistent/app.config.json',
    );
  });

  it('names the file that is not JSON', () => {
    const file = fileURLToPath(new URL('../../package.json', import.meta.url));
    const notJson = fileURLToPath(new URL('./policy.test.ts', import.meta.url));

    expect(() => loadPolicy(notJson)).toThrow(notJson);
    expect(() => loadPolicy(file)).toThrow(/Invalid policy/);
  });
});
