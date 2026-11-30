import type { ErrorCode, PolicyConfig, RouteId } from '@inventory/contracts';
import { setupServer } from 'msw/node';
import { createClock } from './clock';
import { loadPolicy } from './config';
import { createMock } from './createMock';
import { seed } from './seed';
import { memoryStore, withText } from './storage';

const clock = createClock();
const instance = createMock({ storage: memoryStore(), clock, policy: loadPolicy(), seed });

export const server = setupServer(...instance.handlers);

export interface RecordedActivity {
  id: string;
  storeId: string;
  userId: string;
  type: string;
  createdAt: string;
}

/** Controls for tests. */
export const mock = {
  /** Empty storage, default clocks and the configured policy. */
  reset() {
    instance.context.records.clear();
    clock.reset();
    instance.setPolicy(loadPolicy());
  },
  setNow: (instant: string) => clock.setNow(instant),
  advance: (milliseconds: number) => clock.advance(milliseconds),
  setConfig: (policy: PolicyConfig) => instance.setPolicy(policy),
  delay: (milliseconds: number, routeId?: RouteId) =>
    instance.controls.delay(milliseconds, routeId),
  fail: (code: ErrorCode, routeId?: RouteId) => instance.controls.fail(code, routeId),
  clear: () => instance.controls.clear(),
  activityEvents: (): RecordedActivity[] =>
    instance.context.records.list(
      'activity:',
      withText<RecordedActivity>('id', 'storeId', 'userId', 'type', 'createdAt'),
    ),
};
