import { describe, expect, it } from 'vitest';
import {
  actionLabel,
  canLogAction,
  currentAction,
  isLoggableCode,
  isPreviousStay,
  sortHistory,
} from '../src/actions';
import { policy, ZONE } from './fixtures';

const event = (id: string, createdAt: string) => ({ id, createdAt });

// 03:00Z on the 10th is still the 9th in New York.
const before = event('before', '2026-08-10T03:00:00Z');
const first = event('first', '2026-08-10T05:00:00Z');
const later = event('later', '2026-09-01T12:00:00Z');

describe('current action and history', () => {
  it('AR-04: is the latest event on or after the entry date, in store time', () => {
    expect(currentAction([first, later, before], '2026-08-10', ZONE)).toBe(later);
    expect(currentAction([before], '2026-08-10', ZONE)).toBeNull();
    expect(currentAction([first], '2026-08-10', ZONE)).toBe(first);
  });

  it('AR-04: has none without an entry date or events', () => {
    expect(currentAction([later], null, ZONE)).toBeNull();
    expect(currentAction([], '2026-08-10', ZONE)).toBeNull();
  });

  it('AR-05: marks events dated before the entry date as a previous stay', () => {
    expect(isPreviousStay(before, '2026-08-10', ZONE)).toBe(true);
    expect(isPreviousStay(first, '2026-08-10', ZONE)).toBe(false);
    expect(isPreviousStay(before, null, ZONE)).toBe(false);
  });

  it('AR-05: orders history newest first, with a stable order for equal times', () => {
    const a = event('a', later.createdAt);
    const b = event('b', later.createdAt);

    expect(sortHistory([first, a, b, before])).toEqual([b, a, first, before]);
    expect(sortHistory([before, b, first, a])).toEqual([b, a, first, before]);
    expect(currentAction([a, b], '2026-08-10', ZONE)).toBe(b);
  });
});

describe('logging an action', () => {
  it.each([
    ['UNDER_REVIEW', true],
    ['NO_ACTION', true],
    ['OLD_CODE', false],
    ['MADE_UP', false],
    ['', false],
  ])('AR-01, AR-08: code "%s" can be logged: %s', (code, expected) => {
    expect(isLoggableCode(code, policy)).toBe(expected);
  });

  it('AR-08: keeps the label of a retired code', () => {
    expect(actionLabel('OLD_CODE', policy)).toBe('Old Code');
    expect(actionLabel('MADE_UP', policy)).toBe('MADE_UP');
  });

  it('AR-02: allows an action only on an aging vehicle', () => {
    expect(canLogAction({ isAging: true })).toBe(true);
    expect(canLogAction({ isAging: false })).toBe(false);
  });
});
