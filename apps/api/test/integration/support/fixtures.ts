// Seed data of a few rows, for one criterion at a time. Both stores keep their accounts.
import { addDays } from '@inventory/domain/shared';
import { seedFiles, type SeedData } from '../../../src/modules/seed';
import { LOADED_AT, SEED_DIR, seedHarness } from './seed';
import type { TestDatabase } from './database';

export const TODAY = LOADED_AT.toISOString().slice(0, 10);
export const daysAgo = (days: number) => addDays(TODAY, -days);

export interface Line {
  stock: string;
  vin?: string;
  make?: string;
  model?: string;
  year?: string;
  type?: string;
  status?: string;
  /** Days in stock on the load date, or the text to send instead of a date. */
  since?: number | string;
  price?: string;
}

let serial = 0;

export function csv(store: string, line: Line): string {
  const since = line.since ?? 10;
  serial += 1;
  return [
    store,
    line.stock,
    line.vin ?? `FIXTURE${String(serial).padStart(10, '0')}`,
    line.make ?? 'Ford',
    line.model ?? 'Escape',
    line.year ?? '2023',
    line.type ?? 'used',
    line.status ?? 'available',
    typeof since === 'number' ? daysAgo(since) : since,
    line.price ?? '20000',
  ].join(',');
}

export interface Fixture {
  /** Lines of the first store; a string is sent as it is. */
  north?: (Line | string)[];
  harbor?: (Line | string)[];
  events?: SeedData['events'];
}

/** Empties the database and loads the fixture at the seed instant. */
export async function loadFixture(database: TestDatabase, fixture: Fixture) {
  await database.empty();
  const { stores, users } = await seedFiles(SEED_DIR).read();
  const rows = (code: 'north' | 'harbor') =>
    (fixture[code] ?? []).map((line) => (typeof line === 'string' ? line : csv(code, line)));
  const seed = seedHarness(database.url);
  try {
    await seed.load({
      source: {
        read: () =>
          Promise.resolve({
            stores,
            users,
            rows: { north: rows('north'), harbor: rows('harbor') },
            events: fixture.events ?? [],
          }),
      },
    });
  } finally {
    await seed.close();
  }
}
