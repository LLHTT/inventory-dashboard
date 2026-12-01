// Store-scoped queries. They compute nothing about days (ADR-0011).
import { asc, desc, inArray, sql } from 'drizzle-orm';
import type { Database } from '../../../shared/db/connection';
import { importException, syncRun, vehicle } from '../../../shared/db/schema/inventory';
import { inScope } from '../../../shared/db/scope';
import type { InventoryRepository, StoredVehicle } from '../application/ports';

export function inventoryRepository(db: Database): InventoryRepository {
  return (scope) => ({
    async listed() {
      const rows = await db
        .select({
          id: vehicle.id,
          vin: vehicle.vin,
          vinFlag: vehicle.vinFlag,
          stockNumber: vehicle.stockNumber,
          make: vehicle.make,
          model: vehicle.model,
          modelYear: vehicle.modelYear,
          inventoryType: vehicle.inventoryType,
          status: vehicle.status,
          inStockSince: vehicle.inStockSince,
          listPrice: vehicle.listPrice,
          dqCodes: vehicle.dqCodes,
        })
        .from(vehicle)
        .where(
          inScope(scope, vehicle.storeId, inArray(vehicle.status, ['in_stock', 'in_transit'])),
        );
      // The database checks the allowed values of the text columns.
      return rows.map((row) => ({
        ...(row as Omit<StoredVehicle, 'listPrice'>),
        listPrice: row.listPrice === null ? null : Number(row.listPrice),
      }));
    },

    async withProblems() {
      const rows = await db
        .select({
          id: vehicle.id,
          stockNumber: vehicle.stockNumber,
          vin: vehicle.vin,
          make: vehicle.make,
          model: vehicle.model,
          status: vehicle.status,
          dqCodes: vehicle.dqCodes,
          rawRow: vehicle.rawRow,
        })
        .from(vehicle)
        .where(inScope(scope, vehicle.storeId, sql`cardinality(${vehicle.dqCodes}) > 0`))
        .orderBy(asc(vehicle.id));
      return rows as Awaited<ReturnType<ReturnType<InventoryRepository>['withProblems']>>;
    },

    async importExceptions() {
      const rows = await db
        .select({
          id: importException.id,
          reason: importException.reason,
          rawRow: importException.rawRow,
        })
        .from(importException)
        .where(inScope(scope, importException.storeId))
        .orderBy(asc(importException.id));
      return rows as Awaited<ReturnType<ReturnType<InventoryRepository>['importExceptions']>>;
    },

    async lastSyncedAt() {
      const [run] = await db
        .select({ finishedAt: syncRun.finishedAt })
        .from(syncRun)
        .where(inScope(scope, syncRun.storeId))
        .orderBy(desc(syncRun.finishedAt))
        .limit(1);
      return run?.finishedAt ?? null;
    },
  });
}
