import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatters } from '../src/shared/format';

const format = formatters({ locale: 'en-US', currency: 'USD' });

describe('a date without a time', () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each(['America/Los_Angeles', 'Pacific/Kiritimati'])('is the same day in %s', (zone) => {
    vi.stubEnv('TZ', zone);

    expect(format.date('2026-11-27')).toBe('Nov 27, 2026');
  });

  it('stays missing', () => {
    expect(format.date(null)).toBeNull();
  });
});
