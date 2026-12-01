import type { PolicyConfig } from '@inventory/contracts';
import { classifyRows, storeToday, type RejectedRow, type Vehicle } from '@inventory/domain';
import type { Seed, SeedSyncRun } from '../context';

export interface ActionEvent {
  id: string;
  storeId: string;
  vehicleId: string;
  userId: string;
  actionCode: string;
  note: string | null;
  createdAt: string;
  inStockSinceAtEvent: string;
  daysInStockAtEvent: number;
  thresholdAtEvent: number;
  /** Names the submission that created the event, if it named itself. */
  idempotencyKey?: string;
}

export interface ImportException extends RejectedRow {
  storeId: string;
  syncRunId: string;
}

export interface SyncRun extends SeedSyncRun {
  rowsReceived: number;
  rowsStored: number;
  rowsExcepted: number;
}

export interface LoadedSeed {
  vehicles: Vehicle[];
  exceptions: ImportException[];
  syncRuns: SyncRun[];
  actions: ActionEvent[];
}

const KIND = { vehicle: '2', exception: '3' } as const;
const digits = (value: number, length: number) => String(value).padStart(length, '0');

/** The same row always gets the same ID. */
const recordId = (store: number, row: number, kind: keyof typeof KIND) =>
  `${KIND[kind]}0000000-0000-4000-8000-${digits(store + 1, 4)}${digits(row + 1, 8)}`;

/** What a loader would write: every row classified, and the counts of each run. */
export function loadSeed(seed: Seed, policy: PolicyConfig): LoadedSeed {
  const loads = seed.syncRuns.map((run) => {
    const index = seed.stores.findIndex((store) => store.id === run.storeId);
    const store = seed.stores[index];
    if (!store) throw new Error(`Seed: sync run ${run.id} names an unknown store.`);
    const rows = seed.rows[store.id] ?? [];
    const { vehicles, exceptions } = classifyRows({
      storeId: store.id,
      storeCode: store.code,
      timeZone: store.timezone,
      runDate: storeToday(store.timezone, new Date(run.finishedAt)),
      rows,
      policy,
      idFor: (row, kind) => recordId(index, row, kind),
    });
    return {
      vehicles,
      exceptions: exceptions.map((entry) => ({ ...entry, storeId: store.id, syncRunId: run.id })),
      run: {
        ...run,
        rowsReceived: rows.length,
        rowsStored: vehicles.length,
        rowsExcepted: exceptions.length,
      },
    };
  });
  const vehicles = loads.flatMap((load) => load.vehicles);

  const actions = seed.actions.map(({ stockNumber, ...event }) => {
    const matches = vehicles.filter(
      (vehicle) => vehicle.storeId === event.storeId && vehicle.stockNumber === stockNumber,
    );
    const [vehicle, second] = matches;
    if (!vehicle || second) {
      throw new Error(`Seed: event ${event.id} must name one vehicle, not "${stockNumber}".`);
    }
    return { ...event, vehicleId: vehicle.id };
  });

  return {
    vehicles,
    exceptions: loads.flatMap((load) => load.exceptions),
    syncRuns: loads.map((load) => load.run),
    actions,
  };
}
