import { inArray } from 'drizzle-orm';
import type { Database } from '../../../shared/db/connection';
import { actionEvent } from '../../../shared/db/schema/actions';
import { inScope } from '../../../shared/db/scope';
import type { ActionRepository } from '../application/ports';

export function actionRepository(db: Database): ActionRepository {
  return (scope) => ({
    async forVehicles(vehicleIds) {
      if (vehicleIds.length === 0) return [];
      const rows = await db
        .select({
          id: actionEvent.id,
          vehicleId: actionEvent.vehicleId,
          actionCode: actionEvent.actionCode,
          createdAt: actionEvent.createdAt,
        })
        .from(actionEvent)
        .where(
          inScope(scope, actionEvent.storeId, inArray(actionEvent.vehicleId, [...vehicleIds])),
        );
      return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
    },
  });
}
