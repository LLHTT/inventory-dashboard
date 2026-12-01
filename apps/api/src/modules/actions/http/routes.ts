import {
  IDEMPOTENCY_HEADER,
  idempotencyKeySchema,
  type LogActionRequest,
} from '@inventory/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { ApiError } from '../../../shared/http/apiError';
import { registerRoute } from '../../../shared/http/route';
import { logAction } from '../application/logAction';
import { vehicleDetail, type ActionDependencies } from '../application/vehicleDetail';

export type ActionRouteDependencies = ActionDependencies;

const vehicleId = (request: FastifyRequest) => (request.params as { id: string }).id;

function idempotencyKey(request: FastifyRequest): string | null {
  const header = request.headers[IDEMPOTENCY_HEADER];
  if (header === undefined) return null;
  const key = idempotencyKeySchema.safeParse(header);
  if (!key.success) throw new ApiError('VALIDATION');
  return key.data;
}

/** The answer is the same as for an ID that no store has; only the log tells them apart. */
async function notFound(
  { vehicles }: ActionDependencies,
  request: FastifyRequest,
): Promise<ApiError> {
  const id = vehicleId(request);
  try {
    const owner = await vehicles.ownerForAudit(id);
    if (owner !== null && owner !== request.signedIn!.context.storeId) {
      request.log.warn(
        {
          event: 'authz.cross_store_denied',
          targetStoreId: owner,
          resource: 'vehicle',
          resourceId: id,
        },
        'A request for another store’s record was refused.',
      );
    }
  } catch (error) {
    request.log.warn({ err: error }, 'The audit probe failed.');
  }
  return new ApiError('NOT_FOUND');
}

export function registerActionRoutes(
  app: FastifyInstance,
  dependencies: ActionRouteDependencies,
) {
  registerRoute(app, 'vehicle', async (request) => {
    const { context } = request.signedIn!;
    const detail = await vehicleDetail(dependencies, context, vehicleId(request));
    if (!detail) throw await notFound(dependencies, request);
    return detail;
  });

  registerRoute(app, 'logAction', async (request, reply) => {
    const body = request.body as LogActionRequest;
    // The database cannot hold this byte, and removing it would change the note.
    if (body.note?.includes('\0')) throw new ApiError('VALIDATION');
    const result = await logAction(dependencies, request.signedIn!.context, {
      vehicleId: vehicleId(request),
      request: body,
      idempotencyKey: idempotencyKey(request),
    });
    if ('saved' in result) return reply.code(201).send(result.saved);
    if (result.refused === 'NOT_FOUND') throw await notFound(dependencies, request);
    throw new ApiError(result.refused);
  });
}
