// The log is read here; events are appended with the logging route.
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
