// The append-only action log (constitution II): it can only be listed and added to.
import type { ActionEvent } from './seed/load';
import { withText, type Guard, type Records } from './storage';

export const isActionEvent: Guard<ActionEvent> = (value): value is ActionEvent =>
  withText<ActionEvent>(
    'id',
    'storeId',
    'vehicleId',
    'userId',
    'actionCode',
    'createdAt',
    'inStockSinceAtEvent',
  )(value) && typeof (value as ActionEvent).daysInStockAtEvent === 'number';

export const listActions = (records: Records) => records.list('action:', isActionEvent);

/** One key per event, written once. */
export const appendAction = (records: Records, event: ActionEvent) =>
  records.write(`action:${event.id}`, event);
