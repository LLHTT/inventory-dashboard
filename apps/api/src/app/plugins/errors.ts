// One place turns an error into the shared answer. No stack or internal detail leaves.
import type { FastifyError, FastifyInstance, FastifyRequest } from 'fastify';
import { ApiError, errorEnvelope, errorStatus } from '../../shared/http/apiError';
import type { ErrorCode } from '@inventory/contracts';

function codeOf(error: FastifyError | ApiError): ErrorCode {
  if (error instanceof ApiError) return error.code;
  if (error.code?.startsWith('FST_CSRF_')) return 'CSRF';
  // The request itself was at fault: a body that cannot be read, of another type, too big.
  const status = error.statusCode ?? 500;
  return status >= 400 && status < 500 ? 'VALIDATION' : 'INTERNAL';
}

/**
 * A session write that fails after this point would replace the answer with one of
 * Fastify's own. It is tried here, and dropped for this request if it cannot be done.
 */
async function keepSessionWritable(request: FastifyRequest, code: ErrorCode) {
  const drop = () => void Object.assign(request, { session: null });
  if (code === 'INTERNAL') return drop();
  if (!request.session?.isPersisted?.()) return;
  try {
    await request.session.save();
  } catch (error) {
    request.log.warn({ err: error }, 'The session was not saved.');
    drop();
  }
}

export function handleErrors(app: FastifyInstance): void {
  app.setErrorHandler<FastifyError | ApiError>(async (error, request, reply) => {
    const code = codeOf(error);
    if (code === 'INTERNAL') request.log.error({ err: error }, 'A request failed.');
    await keepSessionWritable(request, code);
    return reply.code(errorStatus[code]).send(errorEnvelope(code, request.id));
  });
  app.setNotFoundHandler((request, reply) =>
    reply.code(errorStatus.NOT_FOUND).send(errorEnvelope('NOT_FOUND', request.id)),
  );
}
