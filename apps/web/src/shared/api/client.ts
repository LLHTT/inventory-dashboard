import { errorEnvelopeSchema, IDEMPOTENCY_HEADER, type ErrorCode } from '@inventory/contracts';
import type { ZodType } from 'zod';

export class ApiError extends Error {
  override readonly name = 'ApiError';
  readonly status: number | undefined;
  readonly code: ErrorCode | undefined;

  constructor(message: string, status?: number, code?: ErrorCode) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// The anti-forgery token lives here, in memory, and nowhere else.
let csrfToken: string | undefined;
// Counts sessions, so that a late answer to an earlier one is not acted on.
let session = 0;
let unauthenticated: () => void = () => {};

export function setCsrfToken(token: string): void {
  csrfToken = token;
}

/** Whether this tab holds a token, and so has seen a signed-in session. */
export const hasCsrfToken = (): boolean => csrfToken !== undefined;

export function forgetSession(): void {
  csrfToken = undefined;
  session += 1;
}

/** One listener for answers that say there is no session. Returns its removal. */
export function onUnauthenticated(listener: () => void): () => void {
  unauthenticated = listener;
  return () => {
    if (unauthenticated === listener) unauthenticated = () => {};
  };
}

export interface RequestOptions {
  signal?: AbortSignal;
}

export interface PostOptions extends RequestOptions {
  body?: unknown;
  /** Names the submission, so that sending it again creates nothing new. */
  idempotencyKey?: string;
  /** False when the caller handles a missing session itself, as sign-out does. */
  reportUnauthenticated?: boolean;
}

/** The only network call in the app. */
async function send(path: `/${string}`, init: RequestInit, report: boolean): Promise<Response> {
  const sentIn = session;
  let response: Response;
  try {
    response = await fetch(new URL(`/api${path}`, window.location.origin), {
      ...init,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError('The request did not reach the server.');
  }
  if (response.ok) return response;

  const envelope = errorEnvelopeSchema.safeParse(await response.json().catch(() => undefined));
  const code = envelope.data?.error.code;
  if (code === 'UNAUTHENTICATED' && report && sentIn === session) unauthenticated();
  throw new ApiError(
    envelope.data?.error.message ?? 'The request failed.',
    response.status,
    code,
  );
}

/** Returns data only if it matches the contract. */
async function read<T>(response: Response, schema: ZodType<T>): Promise<T> {
  const body: unknown = await response.json().catch(() => undefined);
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError('The response did not match the contract.', response.status);
  }
  return result.data;
}

export async function apiGet<T>(
  path: `/${string}`,
  schema: ZodType<T>,
  { signal }: RequestOptions = {},
): Promise<T> {
  return read(await send(path, { signal }, true), schema);
}

/** A `null` schema means the route answers with no body. */
export function apiPost(path: `/${string}`, schema: null, options?: PostOptions): Promise<null>;
export function apiPost<T>(
  path: `/${string}`,
  schema: ZodType<T>,
  options?: PostOptions,
): Promise<T>;
export async function apiPost<T>(
  path: `/${string}`,
  schema: ZodType<T> | null,
  { body, idempotencyKey, signal, reportUnauthenticated = true }: PostOptions = {},
): Promise<T | null> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (csrfToken !== undefined) headers['x-csrf-token'] = csrfToken;
  if (idempotencyKey !== undefined) headers[IDEMPOTENCY_HEADER] = idempotencyKey;
  const response = await send(
    path,
    {
      method: 'POST',
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    },
    reportUnauthenticated,
  );
  return schema === null ? null : read(response, schema);
}
