// One place turns an error into the shared answer. No stack or internal detail leaves.
import type { FastifyError, FastifyInstance } from 'fastify';
import { ApiError, errorEnvelope, errorStatus } from '../../shared/http/apiError';
import type { ErrorCode } from '@inventory/contracts';

function codeOf(error: FastifyError | ApiError): ErrorCode {
  if (error instanceof ApiError) return error.code;
  if (error.code?.startsWith('FST_CSRF_')) return 'CSRF';
  // The request itself was at fault: a body that cannot be read, of another type, too big.
  const status = error.statusCode ?? 500;
  return status >= 400 && status < 500 ? 'VALIDATION' : 'INTERNAL';
}

export function handleErrors(app: FastifyInstance): void {
  app.setErrorHandler<FastifyError | ApiError>((error, request, reply) => {
    const code = codeOf(error);
    if (code === 'INTERNAL') {
      request.log.error({ err: error }, 'A request failed.');
      // Nothing of a failed request is saved: a session write that fails again here would
      // replace this answer with one of Fastify's own.
      Object.assign(request, { session: null });
    }
    return reply.code(errorStatus[code]).send(errorEnvelope(code, request.id));
  });
  app.setNotFoundHandler((request, reply) =>
    reply.code(errorStatus.NOT_FOUND).send(errorEnvelope('NOT_FOUND', request.id)),
  );
}
