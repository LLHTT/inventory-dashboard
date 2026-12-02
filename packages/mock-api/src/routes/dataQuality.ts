import type { DataQuality } from '@inventory/contracts';
import { HttpResponse } from 'msw/http';
import type { Resolver } from '../context';
import { signedIn } from './session';

/** BR-25: every exception of the store, whatever the vehicle's status. */
export const dataQuality: Resolver = (context, input) => {
  const { data } = signedIn(context, input);
  return HttpResponse.json<DataQuality>({
    vehicles: data
      .vehicles()
      .filter((vehicle) => vehicle.dqCodes.length > 0)
      .map(({ id, stockNumber, vin, make, model, status, dqCodes, rawRow }) => ({
        id,
        stockNumber,
        vin,
        make,
        model,
        status,
        dqCodes,
        rawRow,
      })),
    importExceptions: data
      .importExceptions()
      .map(({ id, reason, rawRow }) => ({
        id,
        reason,
        rawRow: reason === 'STORE_MISMATCH' ? null : rawRow,
      })),
  });
};
