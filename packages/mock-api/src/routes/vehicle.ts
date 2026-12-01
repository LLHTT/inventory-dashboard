import {
  IDEMPOTENCY_HEADER,
  idempotencyKeySchema,
  logActionRequestSchema,
  type ActionEvent as ActionEventView,
  type LogActionResponse,
  type VehicleDetail,
} from '@inventory/contracts';
import {
  actionLabel,
  canLogAction,
  isLoggableCode,
  isPreviousStay,
  sortHistory,
} from '@inventory/domain';
import { HttpResponse } from 'msw/http';
import { appendAction } from '../actionLog';
import { nextEventTime } from '../clock';
import type { MockContext, Resolver } from '../context';
import type { storeData } from '../data';
import { MockError } from '../errors';
import { parseInput, readBody } from '../request';
import type { ActionEvent } from '../seed/load';
import { signedIn } from './session';
import { agedVehicles, currentOf, toView } from './vehicleView';

type StoreData = ReturnType<typeof storeData>;

/** Any vehicle of the store, whatever its status; another store's is not found. */
function findVehicle(context: MockContext, data: StoreData, id: string | undefined) {
  // An ID is the same in either letter case, as it is to the database.
  const wanted = id?.toLowerCase();
  const vehicle = agedVehicles(context, data).find((entry) => entry.id === wanted);
  if (!vehicle) throw new MockError('NOT_FOUND');
  return vehicle;
}

function eventView(
  context: MockContext,
  data: StoreData,
  event: ActionEvent,
  inStockSince: string | null,
): ActionEventView {
  const userName = data.userName(event.userId);
  // Never invent a name: an event without its user is unreadable data.
  if (userName === undefined) throw new Error(`Event ${event.id} has no user.`);
  return {
    id: event.id,
    actionCode: event.actionCode,
    label: actionLabel(event.actionCode, context.policy()),
    note: event.note,
    userName,
    createdAt: event.createdAt,
    previousStay: isPreviousStay(event, inStockSince, data.store.timezone),
  };
}

export const vehicle: Resolver = (context, input) => {
  const { data } = signedIn(context, input);
  const found = findVehicle(context, data, input.params.id);
  const events = data.actionEvents();
  const own = events.filter((event) => event.vehicleId === found.id);
  return HttpResponse.json<VehicleDetail>({
    vehicle: toView(found, currentOf(context, data, found, own)),
    sourceStatus: found.sourceStatus,
    history: sortHistory(own).map((event) => eventView(context, data, event, found.inStockSince)),
    canLogAction: canLogAction(found),
  });
};

function readKey(request: Request): string | null {
  const header = request.headers.get(IDEMPOTENCY_HEADER);
  return header === null ? null : parseInput(idempotencyKeySchema, header);
}

/** The answer that reports a saved event, as the vehicle stands now. */
function saved(
  context: MockContext,
  data: StoreData,
  found: ReturnType<typeof findVehicle>,
  event: ActionEvent,
) {
  return HttpResponse.json<LogActionResponse>(
    {
      event: eventView(context, data, event, found.inStockSince),
      currentAction: currentOf(context, data, found, data.actionEvents()),
    },
    { status: 201 },
  );
}

export const logAction: Resolver = async (context, input) => {
  const { session, data } = signedIn(context, input);
  const { actionCode, note } = await readBody(input.request, logActionRequestSchema);
  const content = { actionCode, note: note?.trim() ? note : null };
  const key = readKey(input.request);
  // A retry succeeds although the vehicle stopped aging or the code was retired since.
  const earlier =
    key === null
      ? undefined
      : data
          .actionEvents()
          .find((entry) => entry.userId === session.userId && entry.idempotencyKey === key);
  if (earlier) {
    const same =
      earlier.vehicleId === input.params.id?.toLowerCase() &&
      earlier.actionCode === content.actionCode &&
      earlier.note === content.note;
    if (!same) {
      // A vehicle that the store does not hold is not found, whatever key comes with it.
      findVehicle(context, data, input.params.id);
      throw new MockError('IDEMPOTENCY_CONFLICT');
    }
    return saved(context, data, findVehicle(context, data, earlier.vehicleId), earlier);
  }
  if (!isLoggableCode(actionCode, context.policy())) {
    throw new MockError('INVALID_ACTION_CODE');
  }
  const found = findVehicle(context, data, input.params.id);
  const { inStockSince, daysInStock } = found;
  if (!canLogAction(found) || inStockSince === null || daysInStock === null) {
    throw new MockError('VEHICLE_NOT_AGING');
  }

  // The caller supplies the code and the note; everything else is set here (MR-03).
  const event: ActionEvent = {
    id: crypto.randomUUID(),
    storeId: session.storeId,
    vehicleId: found.id,
    userId: session.userId,
    ...content,
    createdAt: nextEventTime(
      context.clock.now(),
      data.actionEvents().map((entry) => entry.createdAt),
    ),
    inStockSinceAtEvent: inStockSince,
    daysInStockAtEvent: daysInStock,
    thresholdAtEvent: context.policy().aging_threshold_days,
    ...(key === null ? {} : { idempotencyKey: key }),
  };
  appendAction(context.records, event);

  return saved(context, data, found, event);
};
