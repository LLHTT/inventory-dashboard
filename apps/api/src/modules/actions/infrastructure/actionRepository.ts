// The only access to action_event. Insert and read only (constitution II).
import { eq, inArray } from 'drizzle-orm';
import type { Database } from '../../../shared/db/connection';
import { actionEvent } from '../../../shared/db/schema/actions';
import { inScope } from '../../../shared/db/scope';
import type { ActionRepository } from '../application/ports';

const columns = {
  id: actionEvent.id,
  vehicleId: actionEvent.vehicleId,
  userId: actionEvent.userId,
  actionCode: actionEvent.actionCode,
  note: actionEvent.note,
  createdAt: actionEvent.createdAt,
};

const stored = <T extends { createdAt: Date }>(row: T) => ({
  ...row,
  createdAt: row.createdAt.toISOString(),
});

export function actionRepository(db: Database): ActionRepository {
  return (scope) => ({
    async forVehicles(vehicleIds) {
      if (vehicleIds.length === 0) return [];
      const rows = await db
        .select(columns)
        .from(actionEvent)
        .where(
          inScope(scope, actionEvent.storeId, inArray(actionEvent.vehicleId, [...vehicleIds])),
        );
      return rows.map(stored);
    },

    async findByKey(userId, idempotencyKey) {
      const [row] = await db
        .select(columns)
        .from(actionEvent)
        .where(
          inScope(
            scope,
            actionEvent.storeId,
            eq(actionEvent.userId, userId),
            eq(actionEvent.idempotencyKey, idempotencyKey),
          ),
        );
      return row ? stored(row) : null;
    },

    async append(event) {
      const written = await db
        .insert(actionEvent)
        .values({ ...event, createdAt: new Date(event.createdAt), storeId: scope.storeId })
        .onConflictDoNothing({ target: [actionEvent.userId, actionEvent.idempotencyKey] })
        .returning({ id: actionEvent.id });
      return written.length > 0;
    },
  });
}
