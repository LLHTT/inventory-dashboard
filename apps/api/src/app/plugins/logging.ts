// docs/system-design.md §9: one request ID, and no secret in any log line.
import { randomUUID } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { FastifyInstance, FastifyServerOptions } from 'fastify';
import { describeError } from '../../shared/db/errors';

export const REQUEST_ID_HEADER = 'x-request-id';
// Written to logs and answers, so only a short plain value is taken over.
const PLAIN_ID = /^[\w.-]{1,128}$/;

export function requestId(request: IncomingMessage): string {
  const given = request.headers[REQUEST_ID_HEADER];
  return typeof given === 'string' && PLAIN_ID.test(given) ? given : randomUUID();
}

export function echoRequestId(app: FastifyInstance): void {
  app.addHook('onRequest', async (request, reply) => {
    reply.header(REQUEST_ID_HEADER, request.id);
  });
}

/**
 * The error that started it, with the driver's own message: a query error of Drizzle
 * repeats the values of the statement, which can hold a session ID or a hash.
 */
function serializeError(error: unknown) {
  const outer = error as Error;
  let first = outer as Error & { code?: unknown };
  while (first?.cause instanceof Error) first = first.cause;
  const reason = describeError(first);
  const context = first === outer || 'query' in outer ? '' : `${outer.message} `;
  return {
    type: first?.name ?? 'Error',
    message: `${context}${reason}`,
    code: typeof first?.code === 'string' ? first.code : undefined,
    stack: frames(first),
    // Where it was caught and wrapped, when that is another place.
    wrappedAt: first === outer ? undefined : frames(outer),
  };
}

/** The call sites only: the other lines of a stack repeat the message and its values. */
const frames = (error: Error | undefined) =>
  (error?.stack ?? '')
    .split('\n')
    .filter((line) => line.startsWith('    at '))
    .join('\n');

export function logOptions(
  level: string,
  stream?: { write(line: string): void },
): Exclude<FastifyServerOptions['logger'], boolean | undefined> {
  return {
    level,
    stream,
    serializers: { err: serializeError },
    redact: [
      'req.headers.cookie',
      'req.headers.authorization',
      'req.headers["x-csrf-token"]',
      'res.headers["set-cookie"]',
      'req.body.password',
      'csrfToken',
      '*.csrfToken',
      'password',
      '*.password',
    ],
  };
}
