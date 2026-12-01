import type { RejectedRow, Vehicle } from '../../inventory';

export interface SeedStoreRecord {
  id: string;
  /** Named by each raw row of the store; not stored. */
  code: string;
  name: string;
  timezone: string;
}

export interface SeedUserRecord {
  id: string;
  storeCode: string;
  loginIdentifier: string;
  displayName: string;
  createdAt: string;
  /** A published demo password (ADR-0012). */
  password: string;
}

export interface SeedEventRecord {
  storeCode: string;
  loginIdentifier: string;
  stockNumber: string;
  actionCode: string;
  note: string | null;
  createdAt: string;
  inStockSinceAtEvent: string;
  daysInStockAtEvent: number;
  thresholdAtEvent: number;
}

export interface SeedData {
  stores: SeedStoreRecord[];
  users: SeedUserRecord[];
  /** The received lines of each store, by store code. */
  rows: Record<string, string[]>;
  events: SeedEventRecord[];
}

/** Where the data of a load comes from. The seed files now; a DMS later (BR-L05). */
export interface InventorySource {
  /** Fails for data that is not marked synthetic (BR-20). */
  read(): Promise<SeedData>;
}

export interface SeedWriter {
  /** True only if every domain table is empty. */
  isEmpty(): Promise<boolean>;
  insertStores(stores: Omit<SeedStoreRecord, 'code'>[]): Promise<void>;
  insertUsers(
    users: {
      id: string;
      storeId: string;
      loginIdentifier: string;
      credential: string;
      displayName: string;
      createdAt: Date;
    }[],
  ): Promise<void>;
  insertSyncRuns(
    runs: {
      id: string;
      storeId: string;
      finishedAt: Date;
      rowsReceived: number;
      rowsStored: number;
      rowsExcepted: number;
    }[],
  ): Promise<void>;
  insertVehicles(vehicles: Vehicle[]): Promise<void>;
  insertImportExceptions(
    exceptions: (RejectedRow & { storeId: string; syncRunId: string })[],
  ): Promise<void>;
  insertBaselines(
    baselines: {
      storeId: string;
      takenAt: Date;
      threshold: number;
      agingCount: number;
      agingValue: number;
    }[],
  ): Promise<void>;
  insertActions(
    events: (Omit<SeedEventRecord, 'storeCode' | 'loginIdentifier' | 'stockNumber' | 'createdAt'> & {
      id: string;
      storeId: string;
      vehicleId: string;
      userId: string;
      createdAt: Date;
    })[],
  ): Promise<void>;
}

export interface SeedStore {
  /** All of the work is kept, or none of it. Only one load works at a time. */
  transaction<T>(work: (writer: SeedWriter) => Promise<T>): Promise<T>;
}
