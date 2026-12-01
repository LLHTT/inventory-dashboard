// AR-04, AR-05 and AR-08: how stored events are shown.
import type { ActionEvent, CurrentAction, PolicyConfig } from '@inventory/contracts';
import {
  actionLabel,
  currentAction,
  isPreviousStay,
  sortHistory,
} from '@inventory/domain/actions';
import type { RequestContext } from '../../../shared/requestContext';
import type { StoredEvent, UserNames } from './ports';

export interface Stay {
  inStockSince: string | null;
}

export function currentOf(
  events: readonly StoredEvent[],
  { inStockSince }: Stay,
  context: RequestContext,
  policy: PolicyConfig,
): CurrentAction {
  const event = currentAction<StoredEvent>(events, inStockSince, context.storeTimeZone);
  if (!event) return null;
  // A retired code keeps its label (AR-08).
  return { code: event.actionCode, label: actionLabel(event.actionCode, policy) };
}

/** Newest first. */
export async function historyOf(
  events: readonly StoredEvent[],
  { inStockSince }: Stay,
  context: RequestContext,
  policy: PolicyConfig,
  userNames: UserNames,
): Promise<ActionEvent[]> {
  const names = await userNames(context, [...new Set(events.map((event) => event.userId))]);
  return sortHistory(events).map((event) => {
    const userName = names.get(event.userId);
    // Never invent a name: an event without its user is unreadable data.
    if (userName === undefined) throw new Error(`Event ${event.id} has no user.`);
    return {
      id: event.id,
      actionCode: event.actionCode,
      label: actionLabel(event.actionCode, policy),
      note: event.note,
      userName,
      createdAt: event.createdAt,
      previousStay: isPreviousStay(event, inStockSince, context.storeTimeZone),
    };
  });
}
