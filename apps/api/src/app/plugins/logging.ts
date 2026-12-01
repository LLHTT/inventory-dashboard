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

/** The driver's own error: a query error of Drizzle repeats the values of the statement. */
function serializeError(error: unknown) {
  let own = error as Error & { code?: unknown; query?: unknown };
  while (own?.query !== undefined && own.cause instanceof Error) own = own.cause;
  return {
    type: own?.name ?? 'Error',
    message: describeError(error),
    code: typeof own?.code === 'string' ? own.code : undefined,
    // The first line of a stack is the message, which is given above.
    stack: own?.stack?.split('\n').slice(1).join('\n') ?? '',
  };
}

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
