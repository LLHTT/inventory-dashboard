import policy from '../../../config/app.config.json';
import { screen, waitFor, within } from '@testing-library/react';
import type { PolicyConfig, Vehicle } from '@inventory/contracts';
import { describe, expect, it } from 'vitest';
import { address, answer, openSignedIn, press, tableRows, tile } from './helpers';
import { mock } from './setup';

const row = async (stock: string) => {
  const found = (await tableRows()).find((entry) => entry['Stock number'] === stock);
  if (!found) throw new Error(`No row ${stock}.`);
  return found;
};
const stocks = async () => (await tableRows()).map((entry) => entry['Stock number']);
const config = policy as PolicyConfig;

const vehicle = (changes: Partial<Vehicle>): Vehicle => ({
  id: '70000000-0000-4000-8000-000000000001',
  stockNumber: 'T-1',
  vin: 'SYNTH000000000001',
  vinFlag: 'valid',
  make: 'Ford',
  model: 'Escape',
  modelYear: 2023,
  inventoryType: 'used',
  status: 'in_stock',
  listPrice: 100,
  inStockSince: '2026-08-01',
  daysInStock: 118,
  isAging: true,
  agingStartDate: '2026-10-31',
  dqCodes: [],
  currentAction: null,
  ...changes,
});

const page = (items: Vehicle[], changes: Record<string, unknown> = {}) => ({
  items,
  page: 1,
  pageSize: 50,
  total: items.length,
  kpis: {
    agingCount: 0,
    agingValue: 0,
    agingWithoutPriceCount: 0,
    averageDaysInStock: null,
    agingPercent: null,
    noDateCount: 0,
  },
  lastSyncedAt: '2026-11-27T14:02:00.000Z',
  synthetic: true,
  ...changes,
});

describe('dashboard header (against the mock)', () => {
  it('names the store, the sync time in its zone and the synthetic data', async () => {
    answer('inventory', page([vehicle({})]));
    await openSignedIn();

    expect(await screen.findByText(/^Last synced at Nov 27, 2026.+[A-Z]{2,}/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Northside Motors');
    expect(screen.getByText('Synthetic data')).toBeInTheDocument();
  });

  it('does not call data synthetic when it is not marked so', async () => {
    answer('inventory', page([vehicle({})], { synthetic: false }));
    await openSignedIn();

    await screen.findByText(/^Last synced at/);
    expect(screen.queryByText('Synthetic data')).not.toBeInTheDocument();
  });
});

describe('inventory table (against the mock)', () => {
  it('AC-01: marks the 91-day vehicle and lists the oldest aging one first (simulated)', async () => {
    await openSignedIn();
    const rows = await tableRows();
    const days = (entry: Record<string, string>) => Number(entry['Days in stock']);
    const aging = rows.filter((entry) => entry['Aging'] === 'Aging');

    expect(rows[0]?.['Aging']).toBe('Aging');
    expect(days(rows[0]!)).toBe(Math.max(...aging.map(days)));
    // Aging first, then by days, as received.
    expect(rows.slice(0, aging.length)).toEqual(aging);
    expect(aging.map(days)).toEqual(aging.map(days).sort((a, b) => b - a));
  });

  it('AC-01: shows a vehicle at 91 days as aging (simulated)', async () => {
    await openSignedIn('/?minDays=91&maxDays=91');

    expect((await row('N-DAY91'))['Aging']).toBe('Aging');
  });

  it('AC-04: shows no aging mark at 90 days (simulated)', async () => {
    await openSignedIn('/?minDays=90&maxDays=90');

    const entry = await row('N-DAY90');
    expect(entry['Days in stock']).toBe('90');
    expect(entry['Aging']).toBe('');
  });

  it('AC-06: lists and marks vehicles by source status (simulated)', async () => {
    await openSignedIn('/?minDays=100');
    const rows = await tableRows();
    const listed = rows.map((entry) => entry['Stock number']);

    // Available, in reconditioning and on hold.
    for (const stock of ['N-SHARED', 'N-RECON', 'N-HOLD']) {
      expect((await row(stock))['Aging'], stock).toBe('Aging');
    }
    expect(await row('N-TRANSIT')).toMatchObject({ Status: 'In transit', Aging: '' });
    for (const stock of ['N-PENDING', 'N-SOLD', 'N-WHOLESALED']) {
      expect(listed).not.toContain(stock);
    }
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('AC-35: shows the current action of the stay, or none (simulated)', async () => {
    await openSignedIn('/?minDays=100');

    expect((await row('N-SHARED'))['Current action']).toBe('Price Reduction Planned');
    // Only an event of a previous stay, and no event at all.
    expect((await row('N-PREVIOUS'))['Current action']).toBe('—No value');
    expect((await row('N-RECON'))['Current action']).toBe('—No value');
  });

  it('AC-35: shows the action of a vehicle that is not aging (simulated)', async () => {
    await openSignedIn('/?make=Kia&model=Rio&minDays=30&maxDays=30');

    expect(await row('N-FRESH')).toMatchObject({
      Aging: '',
      'Current action': 'Promotion/Marketing Push',
    });
  });

  it('AC-35: still shows the label of a code that is no longer active (simulated)', async () => {
    mock.setConfig({
      ...config,
      actions: config.actions.map((action) =>
        action.code === 'PRICE_REDUCTION_PLANNED' ? { ...action, active: false } : action,
      ),
    });
    await openSignedIn('/?minDays=120&maxDays=120');

    expect((await row('N-SHARED'))['Current action']).toBe('Price Reduction Planned');
  });

  it('AC-21: shows money in the configured currency and format (simulated)', async () => {
    mock.setConfig({ ...config, currency: 'EUR', display_format: { locale: 'de-DE' } });
    await openSignedIn('/?minDays=91&maxDays=91');

    expect((await row('N-DAY91'))['List price']).toBe('24.400,00\u00a0€');
    expect(await tile('Aging value')).toMatch(/^[\d.]+,\d{2}\u00a0€/);
  });

  it('AC-21: shows money in dollars with the shipped configuration (simulated)', async () => {
    await openSignedIn('/?minDays=91&maxDays=91');

    expect((await row('N-DAY91'))['List price']).toBe('$24,400.00');
    expect(await tile('Aging value')).toMatch(/^\$[\d,]+\.\d{2}/);
  });

  it('marks missing, invalid and duplicate VINs', async () => {
    await openSignedIn('/?minDays=95&maxDays=112');

    expect((await row('N-NOVIN'))['VIN']).toBe('Missing VIN');
    expect((await row('N-SHORTVIN'))['VIN']).toBe('SYNTH123Invalid VIN');
    expect((await row('N-DUP1'))['VIN']).toBe('SYNTHDUPLICATE001Duplicate VIN');
  });

  it('shows a missing value as no value, never as zero', async () => {
    answer(
      'inventory',
      page([
        vehicle({
          stockNumber: null,
          vin: null,
          make: null,
          model: null,
          status: null,
          listPrice: null,
          daysInStock: null,
          isAging: false,
        }),
      ]),
    );
    await openSignedIn();
    const [entry] = await tableRows();

    expect(entry?.['Stock number']).toBe('No stock number');
    for (const column of ['VIN', 'Make', 'Model', 'Status']) {
      expect(entry?.[column], column).toBe('—No value');
    }
    expect(entry?.['Days in stock']).toBe('—No value');
    expect(entry?.['List price']).toBe('—No value');
  });

  it('links each row to its vehicle and offers no action on it', async () => {
    answer('inventory', page([vehicle({})]));
    await openSignedIn();
    const table = await screen.findByRole('region', { name: 'Inventory' });

    expect(within(table).getByRole('link', { name: 'T-1' })).toHaveAttribute(
      'href',
      '/vehicles/70000000-0000-4000-8000-000000000001',
    );
    expect(within(table).queryByRole('button')).not.toBeInTheDocument();
  });

  it('names the link of a vehicle without a stock number', async () => {
    answer('inventory', page([vehicle({ stockNumber: null })]));
    await openSignedIn();

    expect(await screen.findByRole('link', { name: 'No stock number' })).toBeInTheDocument();
  });

  it('moves between pages, keeping the page in the address', async () => {
    await openSignedIn();
    const first = await stocks();
    const label = screen.getByText(/^Page 1 of 2 · \d+ vehicles$/);

    expect(first).toHaveLength(50);
    expect(label).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    press('Next page');

    await screen.findByText(/^Page 2 of 2/);
    expect(address()).toBe('/?page=2');
    const second = await stocks();
    expect(second.length).toBeGreaterThan(0);
    expect(second.filter((stock) => first.includes(stock))).toEqual([]);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    press('Previous page');

    await screen.findByText(/^Page 1 of 2/);
    expect(address()).toBe('/');
    expect(await stocks()).toEqual(first);
  });

  it('offers the first page from a page past the last one', async () => {
    await openSignedIn('/?page=9');

    expect(await screen.findByText('This page has no vehicles.')).toBeInTheDocument();
    press('First page');

    await screen.findByText(/^Page 1 of 2/);
    await waitFor(() => expect(address()).toBe('/'));
  });

  it('says when the store has no vehicles to show', async () => {
    answer('inventory', page([]));
    await openSignedIn();

    expect(await screen.findByText('There are no vehicles to show.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next page' })).not.toBeInTheDocument();
  });
});
