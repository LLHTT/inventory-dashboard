import { describe, expect, it } from 'vitest';
import { compareWorker } from '../checks/worker-file.js';

describe('mock worker file', () => {
  it('accepts an identical copy', () => {
    expect(compareWorker('a', 'a')).toEqual([]);
  });

  it('rejects an edited copy', () => {
    expect(compareWorker('a // edited', 'a')).toHaveLength(1);
  });
});
