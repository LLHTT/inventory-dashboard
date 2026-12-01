// The seed directory of ADR-0005: the first adapter of the InventorySource port.
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { COLUMNS } from '../../inventory';
import type { InventorySource } from '../application/ports';

const text = z.string().min(1);
const instant = z.iso.datetime();

const manifestSchema = z.strictObject({
  synthetic: z.literal(true, 'the seed must be marked synthetic: true (BR-20)'),
  version: text,
});

const storesSchema = z.strictObject({
  stores: z
    .array(
      z.strictObject({
        id: z.uuid(),
        // The code names a file.
        code: z.string().regex(/^[a-z0-9-]+$/),
        name: text,
        timezone: text,
      }),
    )
    .min(1)
    .refine(
      (stores) => new Set(stores.map((store) => store.code)).size === stores.length,
      'store codes must be unique',
    ),
  users: z.array(
    z.strictObject({
      id: z.uuid(),
      storeCode: text,
      loginIdentifier: text,
      displayName: text,
      createdAt: instant,
      password: text,
    }),
  ),
});

const eventsSchema = z.array(
  z.strictObject({
    storeCode: text,
    loginIdentifier: text,
    stockNumber: text,
    actionCode: text,
    note: text.nullable(),
    createdAt: instant,
    inStockSinceAtEvent: z.iso.date(),
    daysInStockAtEvent: z.int().min(0),
    thresholdAtEvent: z.int().min(0),
  }),
);

export function seedFiles(directory: string): InventorySource {
  /** Fails rather than replace a byte it cannot read: a received row stays unchanged. */
  async function read(file: string): Promise<string> {
    const bytes = await readFile(join(directory, file));
    try {
      return new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes);
    } catch (error) {
      throw new Error(`Seed file ${file}: it is not UTF-8 text.`, { cause: error });
    }
  }

  async function json<T>(file: string, schema: z.ZodType<T>): Promise<T> {
    const content = await read(file);
    let value: unknown;
    try {
      value = JSON.parse(content);
    } catch (error) {
      throw new Error(`Seed file ${file}: ${(error as Error).message}`, { cause: error });
    }
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    const lines = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Seed file ${file}:\n${lines.join('\n')}`);
  }

  /** Every line after the header is a received row, also a blank one (BR-24). */
  async function inventory(code: string): Promise<string[]> {
    const file = `inventory/${code}.csv`;
    const [header, ...rows] = (await read(file)).replace(/\r?\n$/, '').split(/\r?\n/);
    if (header !== COLUMNS.join(',')) {
      throw new Error(`Seed file ${file}: the header must be ${COLUMNS.join(',')}`);
    }
    // The database cannot hold this byte, and dropping it would change the row.
    const zero = rows.findIndex((row) => row.includes('\0'));
    if (zero >= 0) {
      throw new Error(`Seed file ${file} line ${zero + 2}: it holds a zero byte.`);
    }
    return rows;
  }

  return {
    async read() {
      await json('manifest.json', manifestSchema);
      const { stores, users } = await json('stores.json', storesSchema);
      const events = await json('action-events.json', eventsSchema);

      // A file that no store claims would drop its rows without a trace.
      const claimed = new Set(stores.map((store) => `${store.code}.csv`));
      for (const file of await readdir(join(directory, 'inventory'))) {
        if (!file.startsWith('.') && !claimed.has(file)) {
          throw new Error(`Seed file inventory/${file}: no store claims it.`);
        }
      }
      const rows = await Promise.all(
        stores.map(async (store) => [store.code, await inventory(store.code)] as const),
      );
      return { stores, users, events, rows: Object.fromEntries(rows) };
    },
  };
}
