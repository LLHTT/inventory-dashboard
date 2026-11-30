// Synthetic history. A loader may add past events (BR-21).
import { addDays } from '@inventory/domain';
import type { SeedAction, SeedUser } from '../context';
import { managerA, managerB, SEED_DATE } from './stores';

interface Entry {
  user: SeedUser;
  stock: string;
  code: string;
  /** Days before the seed date on which the event happened. */
  daysAgo: number;
  /** Days before the seed date on which the vehicle's stay at that time began. */
  stayBegan: number;
  note?: string;
}

const entries: Entry[] = [
  { user: managerA, stock: 'N-SHARED', code: 'UNDER_REVIEW', daysAgo: 20, stayBegan: 120 },
  {
    user: managerA,
    stock: 'N-SHARED',
    code: 'PRICE_REDUCTION_PLANNED',
    daysAgo: 5,
    stayBegan: 120,
    note: 'Compare with similar listings first.',
  },
  // Before the current entry date, 100 days ago: a previous stay.
  { user: managerA, stock: 'N-PREVIOUS', code: 'WHOLESALE_CANDIDATE', daysAgo: 200, stayBegan: 320 },
  { user: managerA, stock: 'N-FRESH', code: 'PROMOTION_MARKETING_PUSH', daysAgo: 10, stayBegan: 30 },
  { user: managerA, stock: 'N-SOLD', code: 'WHOLESALE_CANDIDATE', daysAgo: 15, stayBegan: 140 },
  { user: managerB, stock: 'H-001', code: 'HOLD_FOR_CUSTOMER', daysAgo: 3, stayBegan: 210 },
];

export const actions: SeedAction[] = entries.map((entry, index) => ({
  id: `60000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  storeId: entry.user.storeId,
  stockNumber: entry.stock,
  userId: entry.user.id,
  actionCode: entry.code,
  note: entry.note ?? null,
  // Mid-afternoon in UTC is the same date in both stores.
  createdAt: `${addDays(SEED_DATE, -entry.daysAgo)}T15:00:00.000Z`,
  inStockSinceAtEvent: addDays(SEED_DATE, -entry.stayBegan),
  daysInStockAtEvent: entry.stayBegan - entry.daysAgo,
  thresholdAtEvent: 90,
}));
