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

  it('fails when the file cannot be read', () => {
    expect(() => loadPolicy('/nonexistent/app.config.json')).toThrow();
  });
});
