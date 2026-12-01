// AR-01 to AR-03, MR-03 and the idempotency rule of docs/backend-plan.md §5.
import { randomUUID } from 'node:crypto';
import type { LogActionRequest, LogActionResponse } from '@inventory/contracts';
import { canLogAction, isLoggableCode } from '@inventory/domain/actions';
import type { RequestContext } from '../../../shared/requestContext';
import { currentOf, historyOf } from './history';
import type { NewEvent, StoredEvent } from './ports';
import type { ActionDependencies } from './vehicleDetail';

export type LogRefusal =
  | 'INVALID_ACTION_CODE'
  | 'NOT_FOUND'
  | 'VEHICLE_NOT_AGING'
  | 'IDEMPOTENCY_CONFLICT';

export type LogResult = { saved: LogActionResponse } | { refused: LogRefusal };

interface Submission {
  vehicleId: string;
  request: LogActionRequest;
  idempotencyKey: string | null;
}

export async function logAction(
  dependencies: ActionDependencies,
  context: RequestContext,
  { vehicleId, request, idempotencyKey }: Submission,
): Promise<LogResult> {
  const { repository, vehicles, userNames, policy, clock } = dependencies;
  const log = repository(context);
  const { actionCode } = request;
  const note = request.note?.trim() ? request.note : null;
  const now = clock.now();

  /** The answer that reports a saved event, as the vehicle stands now. */
  async function report(event: StoredEvent): Promise<LogResult> {
    const found = await vehicles.find(context, event.vehicleId, now);
    if (!found) throw new Error(`Event ${event.id} has no vehicle.`);
    const events = await log.forVehicles([event.vehicleId]);
    const [view] = await historyOf([event], found.vehicle, context, policy, userNames);
    const currentAction = currentOf(events, found.vehicle, context, policy);
    return { saved: { event: view!, currentAction } };
  }

  /** What a key that was already used answers. */
  async function repeated(key: string): Promise<LogResult | null> {
    const earlier = await log.findByKey(context.userId, key);
    if (!earlier) return null;
    const same =
      earlier.vehicleId === vehicleId.toLowerCase() &&
      earlier.actionCode === actionCode &&
      earlier.note === note;
    if (same) return report(earlier);
    // Another store's vehicle is not found, whatever key comes with it.
    const named = await vehicles.find(context, vehicleId, now);
    return { refused: named ? 'IDEMPOTENCY_CONFLICT' : 'NOT_FOUND' };
  }

  // A retry succeeds although the vehicle stopped aging or the code was retired since.
  if (idempotencyKey !== null) {
    const answer = await repeated(idempotencyKey);
    if (answer) return answer;
  }
  if (!isLoggableCode(actionCode, policy)) return { refused: 'INVALID_ACTION_CODE' };
  const found = await vehicles.find(context, vehicleId, now);
  if (!found) return { refused: 'NOT_FOUND' };
  const { id, inStockSince, daysInStock } = found.vehicle;
  if (!canLogAction(found.vehicle) || inStockSince === null || daysInStock === null) {
    return { refused: 'VEHICLE_NOT_AGING' };
  }

  // The caller supplies the code and the note; everything else is set here.
  const event: NewEvent = {
    id: randomUUID(),
    vehicleId: id,
    userId: context.userId,
    actionCode,
    note,
    createdAt: now.toISOString(),
    inStockSinceAtEvent: inStockSince,
    daysInStockAtEvent: daysInStock,
    thresholdAtEvent: policy.aging_threshold_days,
    idempotencyKey,
  };
  if (await log.append(event)) return report(event);
  // Another request with the key wrote first: the database decided between them.
  const answer = idempotencyKey === null ? null : await repeated(idempotencyKey);
  if (!answer) throw new Error('The event was not written.');
  return answer;
}
