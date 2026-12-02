// The read side of the dashboard. Days, aging, filters, order and figures are the domain's
// alone (ADR-0011): the repository limits rows by store and status only.
import {
  PAGE_SIZE,
  type DataQuality,
  type Facets,
  type InventoryPage,
  type InventoryQuery,
  type PolicyConfig,
} from '@inventory/contracts';
import {
  ageVehicle,
  aggregate,
  deriveKpis,
  filterVehicles,
  orderVehicles,
} from '@inventory/domain/inventory';
import type { Clock } from '../../../shared/clock';
import type { RequestContext } from '../../../shared/requestContext';
import type { CurrentActions, InventoryReads } from './ports';
import { vehicleView } from './vehicleView';

export interface ListDependencies {
  reads: InventoryReads;
  currentActions: CurrentActions;
  policy: PolicyConfig;
  clock: Clock;
}

export async function listInventory(
  { reads, currentActions, policy, clock }: ListDependencies,
  context: RequestContext,
  { page = 1, ...filters }: InventoryQuery,
): Promise<InventoryPage> {
  const [stored, lastSyncedAt] = await Promise.all([reads.listed(), reads.lastSyncedAt()]);
  // Data without a load cannot exist: the loader writes both at once.
  if (!lastSyncedAt) throw new Error('The store has no sync run.');

  const storeClock = { timeZone: context.storeTimeZone, now: clock.now() };
  const aged = stored.map((vehicle) =>
    ageVehicle(vehicle, storeClock, policy.aging_threshold_days),
  );
  const matching = filterVehicles(aged, filters);
  const shown = orderVehicles(matching).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const actions = await currentActions.of(context, shown);

  return {
    items: shown.map((vehicle) => ({
      ...vehicleView(vehicle),
      currentAction: actions.get(vehicle.id) ?? null,
    })),
    page,
    pageSize: PAGE_SIZE,
    total: matching.length,
    // Over the whole filtered set, not the page (BR-32).
    kpis: deriveKpis(aggregate(matching)),
    lastSyncedAt: lastSyncedAt.toISOString(),
    // The loader refuses data that is not marked synthetic (BR-20).
    synthetic: true,
  };
}

const unique = (values: (string | null)[]) =>
  [...new Set(values.filter((value) => value !== null))].sort();

export async function listFacets(reads: InventoryReads): Promise<Facets> {
  const listed = await reads.listed();
  return {
    makes: unique(listed.map((vehicle) => vehicle.make)),
    models: unique(listed.map((vehicle) => vehicle.model)),
  };
}

export async function listDataQuality(reads: InventoryReads): Promise<DataQuality> {
  const [vehicles, importExceptions] = await Promise.all([
    reads.withProblems(),
    reads.importExceptions(),
  ]);
  // BR-43: a row naming another store is stored but never shown.
  return {
    vehicles,
    importExceptions: importExceptions.map((entry) =>
      entry.reason === 'STORE_MISMATCH' ? { ...entry, rawRow: null } : entry,
    ),
  };
}
