// Synthetic raw rows, one CSV line per vehicle, as a loader would receive them.
// The comment on a row names the case it covers (spec FR-021).
import { addDays } from '@inventory/domain';
import { SEED_DATE, storeA, storeB } from './stores';

interface Line {
  stock: string;
  vin?: string;
  make?: string;
  model?: string;
  year?: string;
  type?: string;
  status?: string;
  /** Days in stock on the seed date, or the text to send instead of a date. */
  since: number | string;
  price?: string;
  /** The store code the row names. */
  store?: string;
}

let serial = 0;
/** A 17-character made-up VIN, different on every call. */
const nextVin = () => `SYNTH${String(++serial).padStart(12, '0')}`;

function csv(storeCode: string, line: Line): string {
  const since = typeof line.since === 'number' ? addDays(SEED_DATE, -line.since) : line.since;
  return [
    line.store ?? storeCode,
    line.stock,
    line.vin ?? nextVin(),
    line.make ?? 'Ford',
    line.model ?? 'Escape',
    line.year ?? '2023',
    line.type ?? 'used',
    line.status ?? 'available',
    since,
    line.price ?? '21500',
  ].join(',');
}

const northCases: Line[] = [
  // Aging boundaries: day 0, day 90 (not aging), day 91 (aging).
  { stock: 'N-DAY0', since: 0, make: 'Honda', model: 'Accord', type: 'new', price: '31900' },
  { stock: 'N-DAY90', since: 90, make: 'Honda', model: 'CR-V', price: '28750' },
  { stock: 'N-DAY91', since: 91, make: 'Honda', model: 'Accord', price: '24400' },
  // Every source status, and one that is not recognised.
  { stock: 'N-RECON', since: 120, status: 'in reconditioning', make: 'Toyota', model: 'Camry' },
  { stock: 'N-HOLD', since: 150, status: 'on hold', make: 'Toyota', model: 'RAV4', type: 'cpo' },
  { stock: 'N-TRANSIT', since: 200, status: 'in transit', make: 'Kia', model: 'Sorento' },
  { stock: 'N-PENDING', since: 130, status: 'sold pending delivery' },
  // Sold, with a code: the data-quality list includes it.
  { stock: 'N-SOLD', since: 140, status: 'sold', make: 'Kia', model: 'Sorento', price: '' },
  { stock: 'N-WHOLESALED', since: 160, status: 'wholesaled', type: 'wholesale' },
  { stock: 'N-UNKNOWN', since: 100, status: 'at auction' },
  // One row for each remaining data-quality code.
  { stock: 'N-NODATE', since: '', make: 'Toyota', model: 'Corolla' },
  { stock: 'N-BADDATE', since: '27/08/2026' },
  { stock: 'N-FUTURE', since: '2026-12-15' },
  { stock: 'N-NOVIN', since: 112, vin: '' },
  { stock: 'N-SHORTVIN', since: 108, vin: 'SYNTH123' },
  { stock: 'N-DUP1', since: 105, vin: 'SYNTHDUPLICATE001', make: 'Ford', model: 'F-150' },
  { stock: 'N-DUP2', since: 95, vin: 'SYNTHDUPLICATE001', make: 'Ford', model: 'F-150' },
  { stock: 'N-NOPRICE', since: 135, price: '', make: 'Ford', model: 'F-150' },
  { stock: 'N-ZEROPRICE', since: 40, price: '0' },
  { stock: 'N-NOMAKE', since: 99, make: '' },
  { stock: 'N-NOMODEL', since: 45, model: '' },
  { stock: 'N-BADTYPE', since: 60, type: 'rental' },
  { stock: 'N-BADYEAR', since: 101, year: '23' },
  // The same VIN as one vehicle of the other store.
  { stock: 'N-SHARED', since: 120, vin: 'SYNTHSHARED000001', make: 'Honda', model: 'CR-V' },
  // Seeded history: an earlier stay, and a vehicle that is not aging.
  { stock: 'N-PREVIOUS', since: 100, make: 'Toyota', model: 'Camry' },
  { stock: 'N-FRESH', since: 30, make: 'Kia', model: 'Rio', type: 'demo' },
  // Rows that cannot become vehicles of this store.
  { stock: 'X-900', since: 80, store: 'harbor' },
];

const models: [string, string][] = [
  ['Ford', 'Escape'],
  ['Honda', 'Accord'],
  ['Toyota', 'Corolla'],
  ['Kia', 'Rio'],
  ['Honda', 'CR-V'],
  ['Ford', 'F-150'],
];

/** Fixed filler stock, so that one store has more than one page. */
const northFiller: Line[] = Array.from({ length: 50 }, (_, i) => {
  const [make, model] = models[i % models.length] ?? ['Ford', 'Escape'];
  return {
    stock: `N-${String(i + 1).padStart(3, '0')}`,
    make,
    model,
    year: String(2020 + (i % 6)),
    status: i % 11 === 10 ? 'in transit' : 'available',
    since: (i * 7) % 130,
    price: String(15000 + i * 425),
  };
});

const harborCases: Line[] = [
  { stock: 'H-SHARED', since: 118, vin: 'SYNTHSHARED000001', make: 'Honda', model: 'CR-V' },
  { stock: 'H-001', since: 210, make: 'Subaru', model: 'Outback', price: '26900' },
  { stock: 'H-002', since: 97, make: 'Toyota', model: 'Camry', price: '' },
  { stock: 'H-003', since: 91, make: 'Mazda', model: 'CX-5' },
  { stock: 'H-004', since: 90, make: 'Mazda', model: 'CX-5' },
  { stock: 'H-005', since: 64, make: 'Honda', model: 'Accord', type: 'new' },
  { stock: 'H-006', since: 33, make: 'Subaru', model: 'Forester' },
  { stock: 'H-007', since: 12, make: 'Ford', model: 'F-150', status: 'on hold' },
  { stock: 'H-008', since: 5, make: 'Toyota', model: 'RAV4', status: 'in transit' },
  { stock: 'H-009', since: 143, make: 'Kia', model: 'Sorento', status: 'sold' },
];

export const rows: Record<string, string[]> = {
  [storeA.id]: [
    ...[...northCases, ...northFiller].map((line) => csv(storeA.code, line)),
    `${storeA.code},N-BROKEN,line cut short`,
  ],
  [storeB.id]: harborCases.map((line) => csv(storeB.code, line)),
};
