// One key for each submission, kept while the same content is retried, so that a retry
// after a lost answer creates no second event.

export interface Submission {
  content: string;
  key: string;
}

/** Not `randomUUID`, which a browser offers only to a secure address. */
export const newSubmissionKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
