import { describe, expect, it } from 'vitest';
import { createClock, nextEventTime, SEED_NOW } from '../src/clock';

describe('mock clocks', () => {
  it('keeps business time fixed while elapsed time passes', () => {
    let real = 1_000;
    const clock = createClock(() => real);
    real += 3_600_000;

    expect(clock.now().toISOString()).toBe(SEED_NOW);
    expect(clock.elapsed()).toBe(3_601_000);
  });

  it('sets and advances each clock on its own, and resets both', () => {
    const clock = createClock(() => 0);
    clock.setNow('2027-01-01T00:00:00.000Z');
    expect(clock.elapsed()).toBe(0);
    clock.advance(5_000);
    expect(clock.now().toISOString()).toBe('2027-01-01T00:00:00.000Z');
    expect(clock.elapsed()).toBe(5_000);
    clock.reset();
    expect([clock.now().toISOString(), clock.elapsed()]).toEqual([SEED_NOW, 0]);
  });

  it('orders a new event after every stored one', () => {
    const now = new Date(SEED_NOW);

    expect(nextEventTime(now, [])).toBe(SEED_NOW);
    expect(nextEventTime(now, ['2026-01-01T00:00:00.000Z'])).toBe(SEED_NOW);
    expect(nextEventTime(now, [SEED_NOW])).toBe('2026-11-27T18:00:01.000Z');
    expect(nextEventTime(now, ['2026-11-27T18:00:05.000Z', SEED_NOW])).toBe(
      '2026-11-27T18:00:06.000Z',
    );
  });
});
