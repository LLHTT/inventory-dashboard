/** The instant the demo is set at: a fixed business date for every run (research R2). */
export const SEED_NOW = '2026-11-27T18:00:00.000Z';

export interface Clock {
  /** Business time: store dates, aging and event timestamps. */
  now(): Date;
  /** Passing time in milliseconds: session expiry and the sign-in limit. */
  elapsed(): number;
}

export function createClock(realTime: () => number = () => Date.now()) {
  let now = SEED_NOW;
  let offset = 0;
  return {
    now: () => new Date(now),
    elapsed: () => realTime() + offset,
    setNow(instant: string) {
      now = instant;
    },
    advance(milliseconds: number) {
      offset += milliseconds;
    },
    reset() {
      now = SEED_NOW;
      offset = 0;
    },
  };
}

/** A new event sorts after every stored one, even though business time stands still. */
export function nextEventTime(now: Date, storedTimes: readonly string[]): string {
  const latest = Math.max(...storedTimes.map((time) => Date.parse(time)), -Infinity);
  return new Date(Math.max(now.getTime(), latest + 1000)).toISOString();
}
