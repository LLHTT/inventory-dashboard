// The backend loads seed/, the mock holds its own copy. They must hold the same cases
// (docs/backend-plan.md §4).
import { COLUMNS } from '@inventory/domain';
import { describe, expect, it } from 'vitest';
import events from '../../../seed/action-events.json';
import harbor from '../../../seed/inventory/harbor.csv?raw';
import north from '../../../seed/inventory/north.csv?raw';
import manifest from '../../../seed/manifest.json';
import files from '../../../seed/stores.json';
import { seed } from '../src/seed';

const inventory: Record<string, string> = { north, harbor };

/** The digest the mock keeps for a demo password. */
async function digest(password: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

const codeOf = (storeId: string) => seed.stores.find((store) => store.id === storeId)?.code;

describe('the seed files and the mock seed', () => {
  it('are both marked synthetic, with one version', () => {
    expect(manifest).toEqual({ synthetic: true, version: seed.version });
  });

  it('hold the same stores', () => {
    expect(files.stores).toEqual(seed.stores);
  });

  it('hold the same accounts and passwords', async () => {
    const fromFiles = await Promise.all(
      files.users.map(async ({ password, ...user }) => ({
        ...user,
        passwordDigest: await digest(password),
      })),
    );
    const fromMock = seed.users.map(({ storeId, ...user }) => ({
      ...user,
      storeCode: codeOf(storeId),
    }));

    expect(fromFiles).toEqual(fromMock);
  });

  it('hold the same rows, under the column header', () => {
    for (const store of seed.stores) {
      const lines = (inventory[store.code] ?? '').replace(/\n$/, '').split('\n');

      expect(lines[0]).toBe(COLUMNS.join(','));
      expect(lines.slice(1)).toEqual(seed.rows[store.id]);
    }
  });

  it('hold the same past events', () => {
    const fromMock = seed.actions.map((action) => ({
      storeCode: codeOf(action.storeId),
      loginIdentifier: seed.users.find((user) => user.id === action.userId)?.loginIdentifier,
      stockNumber: action.stockNumber,
      actionCode: action.actionCode,
      note: action.note,
      createdAt: action.createdAt,
      inStockSinceAtEvent: action.inStockSinceAtEvent,
      daysInStockAtEvent: action.daysInStockAtEvent,
      thresholdAtEvent: action.thresholdAtEvent,
    }));

    expect(events).toEqual(fromMock);
  });
});
