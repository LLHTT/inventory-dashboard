import { nextEventTime } from './clock';
import type { MockContext } from './context';
import { withText } from './storage';

export interface ActivityEvent {
  id: string;
  storeId: string;
  userId: string;
  type: 'login' | 'dashboard_view';
  createdAt: string;
}

export const isActivity = withText<ActivityEvent>('id', 'storeId', 'userId', 'type', 'createdAt');

/** MR-01. Insert only. */
export function recordActivity(
  { records, clock }: MockContext,
  who: { storeId: string; userId: string },
  type: ActivityEvent['type'],
): void {
  const times = records.list('activity:', isActivity).map((event) => event.createdAt);
  const event: ActivityEvent = {
    id: crypto.randomUUID(),
    storeId: who.storeId,
    userId: who.userId,
    type,
    createdAt: nextEventTime(clock.now(), times),
  };
  records.write(`activity:${event.id}`, event);
}
