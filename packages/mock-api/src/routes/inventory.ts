import {
  inventoryQuerySchema,
  PAGE_SIZE,
  type Facets,
  type InventoryPage,
} from '@inventory/contracts';
import {
  aggregate,
  deriveKpis,
  filterVehicles,
  listedVehicles,
  orderVehicles,
} from '@inventory/domain';
import { HttpResponse } from 'msw/http';
import { recordActivity } from '../activity';
import type { Resolver } from '../context';
import { readQuery } from '../request';
import { signedIn } from './session';
import { agedVehicles, currentOf, toView } from './vehicleView';

export const inventory: Resolver = (context, input) => {
  const { session, data } = signedIn(context, input);
  const { page = 1, ...filters } = readQuery(input.request, inventoryQuerySchema);
  const matching = filterVehicles(listedVehicles(agedVehicles(context, data)), filters);
  const events = data.actionEvents();
  const items = orderVehicles(matching)
    .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    .map((vehicle) => toView(vehicle, currentOf(context, data, vehicle, events)));

  const body: InventoryPage = {
    items,
    page,
    pageSize: PAGE_SIZE,
    total: matching.length,
    // Over the whole filtered set, not the page (BR-32).
    kpis: deriveKpis(aggregate(matching)),
    lastSyncedAt: data.syncRun.finishedAt,
    synthetic: context.seed.synthetic,
  };
  recordActivity(context, session, 'dashboard_view');
  return HttpResponse.json(body);
};

const unique = (values: (string | null)[]) =>
  [...new Set(values.filter((value) => value !== null))].sort();

export const facets: Resolver = (context, input) => {
  const { data } = signedIn(context, input);
  const listed = listedVehicles(data.vehicles());
  return HttpResponse.json<Facets>({
    makes: unique(listed.map((vehicle) => vehicle.make)),
    models: unique(listed.map((vehicle) => vehicle.model)),
  });
};
