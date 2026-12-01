import type { InventoryQuery, PolicyConfig } from '@inventory/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ActivityLog } from '../../../shared/activityLog';
import type { Clock } from '../../../shared/clock';
import { registerRoute } from '../../../shared/http/route';
import type { CurrentActions, InventoryRepository } from '../application/ports';
import { listDataQuality, listFacets, listInventory } from '../application/reads';

export interface InventoryRouteDependencies {
  repository: InventoryRepository;
  currentActions: CurrentActions;
  activity: ActivityLog;
  clock: Clock;
  policy: PolicyConfig;
}

export function registerInventoryRoutes(
  app: FastifyInstance,
  { repository, currentActions, activity, clock, policy }: InventoryRouteDependencies,
) {
  /** The session's store, and nothing a caller says, chooses the data (ADR-0003). */
  const own = (request: FastifyRequest) => {
    const { context } = request.signedIn!;
    return { context, reads: repository(context) };
  };

  registerRoute(app, 'inventory', async (request) => {
    const { context, reads } = own(request);
    const page = await listInventory(
      { reads, currentActions, policy, clock },
      context,
      request.query as InventoryQuery,
    );
    await activity.record({
      type: 'dashboard_view',
      userId: context.userId,
      storeId: context.storeId,
    });
    return page;
  });

  registerRoute(app, 'facets', async (request) => listFacets(own(request).reads));

  registerRoute(app, 'dataQuality', async (request) => listDataQuality(own(request).reads));
}
