// BR-15 to BR-21 and BR-24: one load, into an empty database, all or nothing.
import { randomUUID } from 'node:crypto';
import type { PolicyConfig } from '@inventory/contracts';
import type { PasswordHasher } from '../../auth';
import { importRows, takeBaseline, type Vehicle } from '../../inventory';
import type { InventorySource, SeedData, SeedStore } from './ports';

export interface SeedDependencies {
  source: InventorySource;
  store: SeedStore;
  hasher: PasswordHasher;
  policy: PolicyConfig;
  now: () => Date;
}

export interface StoreReport {
  storeCode: string;
  rowsReceived: number;
  rowsStored: number;
  rowsExcepted: number;
}

/** The past events, joined to the records they name (BR-21). */
function resolveEvents(
  data: SeedData,
  vehicles: readonly Vehicle[],
  policy: PolicyConfig,
  now: Date,
) {
  return data.events.map((event, index) => {
    const { storeCode, loginIdentifier, stockNumber, createdAt, ...values } = event;
    const refuse = (problem: string) => new Error(`Seed event ${index + 1}: ${problem}.`);

    const storeId = data.stores.find((store) => store.code === storeCode)?.id;
    if (!storeId) throw refuse(`no store has the code "${storeCode}"`);
    const [vehicle, second] = vehicles.filter(
      (entry) => entry.storeId === storeId && entry.stockNumber === stockNumber,
    );
    if (!vehicle || second) throw refuse(`it must name one vehicle, not "${stockNumber}"`);
    const user = data.users.find(
      (entry) => entry.storeCode === storeCode && entry.loginIdentifier === loginIdentifier,
    );
    if (!user) throw refuse(`"${loginIdentifier}" is no user of the store "${storeCode}"`);
    if (!policy.actions.some((action) => action.code === values.actionCode)) {
      throw refuse(`the action "${values.actionCode}" is not configured`);
    }
    const at = new Date(createdAt);
    if (at > now) throw refuse('it is dated after the load');

    return {
      ...values,
      id: randomUUID(),
      storeId,
      vehicleId: vehicle.id,
      userId: user.id,
      createdAt: at,
    };
  });
}

/** BR-19: the one refusal that starting the containers again expects. */
export class DatabaseNotEmpty extends Error {
  override readonly name = 'DatabaseNotEmpty';

  constructor() {
    super('The database is not empty, so nothing was changed. In development, reset it first.');
  }
}

export async function loadSeed({
  source,
  store,
  hasher,
  policy,
  now,
}: SeedDependencies): Promise<StoreReport[]> {
  const data = await source.read();
  const users = await Promise.all(
    data.users.map(async ({ storeCode, password, createdAt, ...user }) => {
      const storeId = data.stores.find((entry) => entry.code === storeCode)?.id;
      if (!storeId) throw new Error(`Seed: the user "${user.loginIdentifier}" has no store.`);
      return {
        ...user,
        storeId,
        createdAt: new Date(createdAt),
        credential: await hasher.hash(password),
      };
    }),
  );

  return store.transaction(async (writer) => {
    if (!(await writer.isEmpty())) {
      throw new DatabaseNotEmpty();
    }
    // The instant the rows and the baseline are judged at.
    const startedAt = now();
    const loads = data.stores.map((entry) => {
      const rows = data.rows[entry.code] ?? [];
      const { vehicles, exceptions } = importRows({ store: entry, rows, now: startedAt, policy });
      const syncRunId = randomUUID();
      return {
        vehicles,
        exceptions: exceptions.map((exception) => ({
          ...exception,
          storeId: entry.id,
          syncRunId,
        })),
        run: {
          id: syncRunId,
          storeId: entry.id,
          rowsReceived: rows.length,
          rowsStored: vehicles.length,
          rowsExcepted: exceptions.length,
        },
        baseline: {
          storeId: entry.id,
          // The instant the figures are computed for (MR-02).
          takenAt: startedAt,
          ...takeBaseline({ vehicles, store: entry, now: startedAt, policy }),
        },
        storeCode: entry.code,
      };
    });
    const vehicles = loads.flatMap((load) => load.vehicles);
    const events = resolveEvents(data, vehicles, policy, startedAt);

    await writer.insertStores(
      data.stores.map(({ id, name, timezone }) => ({ id, name, timezone })),
    );
    await writer.insertUsers(users);
    await writer.insertVehicles(vehicles);
    // One completion time, read after the bulk of the writing: "last synced at" (BR-17).
    const completedAt = now();
    await writer.insertSyncRuns(
      loads.map((load) => ({ ...load.run, finishedAt: completedAt })),
    );
    await writer.insertImportExceptions(loads.flatMap((load) => load.exceptions));
    await writer.insertBaselines(loads.map((load) => load.baseline));
    await writer.insertActions(events);

    return loads.map(({ storeCode, run }) => ({
      storeCode,
      rowsReceived: run.rowsReceived,
      rowsStored: run.rowsStored,
      rowsExcepted: run.rowsExcepted,
    }));
  });
}
