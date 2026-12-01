// The idempotency key of a submission. `useLogAction` decides how long one is kept.

export interface Submission {
  content: string;
  key: string;
}

/** Not `randomUUID`, which a browser offers only to a secure address. */
export const newSubmissionKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
