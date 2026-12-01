// One key for each submission, kept while the same content is retried, so that a retry
// after a lost answer creates no second event.
import type { LogActionRequest } from '@inventory/contracts';
import type { QueryClient } from '@tanstack/react-query';

/** For each session's cache, and each vehicle: the submission not yet known to be saved. */
const pending = new WeakMap<QueryClient, Map<string, { content: string; key: string }>>();

/** Not `randomUUID`, which a browser offers only to a secure address. */
const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

export function submissionKey(
  client: QueryClient,
  vehicleId: string,
  { actionCode, note }: LogActionRequest,
): string {
  const ofSession = pending.get(client) ?? new Map<string, { content: string; key: string }>();
  pending.set(client, ofSession);
  const content = JSON.stringify([actionCode, note ?? null]);
  const earlier = ofSession.get(vehicleId);
  if (earlier?.content === content) return earlier.key;
  const key = newKey();
  ofSession.set(vehicleId, { content, key });
  return key;
}

/** The submission is saved: the same content sent again is a new one. */
export function forgetSubmission(client: QueryClient, vehicleId: string): void {
  pending.get(client)?.delete(vehicleId);
}
