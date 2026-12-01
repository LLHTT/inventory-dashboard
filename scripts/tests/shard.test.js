import { describe, expect, it } from 'vitest';
import { selectShard } from '../lib/shard.js';

const cases = ['a', 'b', 'c', 'd', 'e'];

describe('violation shards', () => {
  it('runs every case when no shard is named', () => {
    expect(selectShard(cases, undefined)).toEqual(cases);
  });

  it.each([1, 2, 3, 5])('runs each case in exactly one of %i shards', (count) => {
    const shards = Array.from({ length: count }, (_, i) =>
      selectShard(cases, `${i + 1}/${count}`),
    );

    expect(shards.flat().sort()).toEqual(cases);
  });

  it.each(['', '0/2', '3/2', '1', '1/0', 'a/b', '1/2/3', ' 1/2'])(
    'refuses "%s" rather than skipping cases',
    (shard) => {
      expect(() => selectShard(cases, shard)).toThrow('VIOLATION_SHARD');
    },
  );

  it('refuses a shard that would hold no case', () => {
    expect(() => selectShard(cases, '6/6')).toThrow('VIOLATION_SHARD');
  });
});
