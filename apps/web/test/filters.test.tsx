import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { forgetSession } from '../src/shared/api';
import {
  address,
  answer,
  open,
  openSignedIn,
  press,
  recordRequests,
  tableRows,
  tile,
  type,
} from './helpers';
import { mock } from './setup';

const TILES = ['Aging vehicles', 'Aging value', 'Average days in stock', '% of lot aging'];
const figures = async () => Promise.all(TILES.map(tile));
const choose = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const ready = () => screen.findByLabelText('Make');
const inventoryRequests = (requests: string[]) =>
  requests.filter((request) => /^GET \/inventory(\?|$)/.test(request));
const FIX = 'Correct the days filter to see the vehicles.';

async function back() {
  window.history.back();
  await new Promise((resolve) => window.addEventListener('popstate', resolve, { once: true }));
}

describe('KPI tiles (against the mock)', () => {
  it('AC-19: shows each figure with the counts that qualify it (simulated)', async () => {
    // The figures the criterion states for its five vehicles; the domain tests compute them.
    answer('inventory', {
      items: [],
      page: 1,
      pageSize: 50,
      total: 0,
      kpis: {
        agingCount: 2,
        agingValue: 20000,
        agingWithoutPriceCount: 1,
        averageDaysInStock: 80,
        agingPercent: 50,
        noDateCount: 1,
      },
      lastSyncedAt: '2026-11-27T14:02:00.000Z',
      synthetic: true,
    });
    await openSignedIn();

    expect(await figures()).toEqual([
      '2',
      '$20,000.001 aging vehicle without a price',
      '80',
      '50%1 without a valid entry date',
    ]);
  });

  it('AC-20: shows zero counts and no percent or average for no match (simulated)', async () => {
    await openSignedIn('/?make=Nothing');

    expect(await figures()).toEqual([
      '0',
      '$0.000 aging vehicles without a price',
      '—No value',
      '—No value0 without a valid entry date',
    ]);
    expect(screen.getByText('No vehicles match these filters.')).toBeInTheDocument();
    // An unknown make stays visible as the choice.
    expect(await ready()).toHaveValue('Nothing');
  });
});

describe('filters (against the mock)', () => {
  it('AC-18: filters rows and KPIs together and holds them in the address (simulated)', async () => {
    await openSignedIn();
    await ready();
    const before = await figures();

    choose('Make', 'Honda');
    choose('Model', 'Accord');
    // Moving from one entry to the next applies the first.
    type('Minimum days', '50');
    fireEvent.blur(screen.getByLabelText('Minimum days'));
    type('Maximum days', '100');

    await waitFor(() =>
      expect(address()).toBe('/?make=Honda&model=Accord&minDays=50&maxDays=100'),
    );
    const rows = await tableRows();
    expect(rows.length).toBeGreaterThan(0);
    for (const entry of rows) {
      expect(entry).toMatchObject({ Make: 'Honda', Model: 'Accord' });
      expect(Number(entry['Days in stock'])).toBeGreaterThanOrEqual(50);
      expect(Number(entry['Days in stock'])).toBeLessThanOrEqual(100);
    }
    const aging = rows.filter((entry) => entry['Aging'] === 'Aging').length;
    expect(await tile('Aging vehicles')).toBe(String(aging));
    expect(await figures()).not.toEqual(before);
  });

  it('shows the same view after a reload', async () => {
    await openSignedIn('/?make=Ford&minDays=10&page=1');
    const rows = await tableRows();
    const shown = await figures();
    cleanup();
    forgetSession();

    open('/?make=Ford&minDays=10&page=1');

    expect(await tableRows()).toEqual(rows);
    expect(await figures()).toEqual(shown);
    expect(await ready()).toHaveValue('Ford');
    expect(screen.getByLabelText('Minimum days')).toHaveValue(10);
  });

  it('goes back to the previous filters, with the controls matching', async () => {
    await openSignedIn();
    await ready();
    choose('Make', 'Kia');
    await waitFor(() => expect(address()).toBe('/?make=Kia'));
    const kia = await tableRows();
    choose('Make', 'Ford');
    await waitFor(() => expect(address()).toBe('/?make=Ford'));

    await back();

    expect(address()).toBe('/?make=Kia');
    await waitFor(() => expect(screen.getByLabelText('Make')).toHaveValue('Kia'));
    expect(await tableRows()).toEqual(kia);
  });

  it('returns to the first page when a filter changes or is reset', async () => {
    await openSignedIn('/?page=2');
    await ready();
    await screen.findByText(/^Page 2 of 2/);

    choose('Make', 'Ford');
    await waitFor(() => expect(address()).toBe('/?make=Ford'));

    press('Reset filters');
    await waitFor(() => expect(address()).toBe('/'));
    await screen.findByText(/^Page 1 of 2/);
    expect(screen.getByLabelText('Make')).toHaveValue('');
  });

  it('applies typed days once typing pauses, as one step of history', async () => {
    await openSignedIn();
    await ready();
    const requests = recordRequests();
    const steps = window.history.length;
    vi.useFakeTimers({ shouldAdvanceTime: true });

    type('Minimum days', '1');
    await vi.advanceTimersByTimeAsync(200);
    type('Minimum days', '12');
    await vi.advanceTimersByTimeAsync(200);
    type('Minimum days', '120');
    expect(address()).toBe('/');
    await vi.advanceTimersByTimeAsync(500);

    await waitFor(() => expect(address()).toBe('/?minDays=120'));
    await screen.findByRole('region', { name: 'Inventory' });
    expect(window.history.length).toBe(steps + 1);
    expect(inventoryRequests(requests)).toEqual(['GET /inventory?minDays=120']);
  });

  it.each([
    ['on Enter', (input: HTMLElement) => fireEvent.keyDown(input, { key: 'Enter' })],
    ['when the entry is left', (input: HTMLElement) => fireEvent.blur(input)],
  ])('applies typed days at once %s', async (_case, leave) => {
    await openSignedIn();
    await ready();

    type('Maximum days', '60');
    leave(screen.getByLabelText('Maximum days'));

    expect(address()).toBe('/?maxDays=60');
  });

  it('does not bring back an entry that reset removed', async () => {
    await openSignedIn('/?make=Ford');
    await ready();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    type('Minimum days', '40');

    press('Reset filters');
    await vi.advanceTimersByTimeAsync(1000);

    expect(address()).toBe('/');
    expect(screen.getByLabelText('Minimum days')).toHaveValue(null);
  });

  it.each([
    ['a negative number', '/?minDays=-1', 'Minimum days', /Enter a whole number of days\./],
    ['a fraction', '/?maxDays=1.5', 'Maximum days', /Enter a whole number of days\./],
    ['text', '/?minDays=abc', 'Minimum days', /Enter a whole number.+“abc” is not one\./],
    [
      'a minimum above the maximum',
      '/?minDays=90&maxDays=10',
      'Minimum days',
      /The minimum must not be above the maximum\./,
    ],
  ])('shows why %s cannot filter, and no results', async (_case, path, label, message) => {
    const requests = recordRequests();
    await openSignedIn(path);
    await ready();

    expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message);
    expect(screen.getByLabelText(label)).toBeInvalid();
    expect(screen.getByText(FIX)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Inventory' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Aging vehicles' })).not.toBeInTheDocument();
    // The filter is never sent; only the store's sync facts are read, for the header.
    await screen.findByText(/^Last synced at/);
    expect(screen.getByText('Synthetic data')).toBeInTheDocument();
    expect(inventoryRequests(requests)).toEqual(['GET /inventory']);
  });

  it('removes the results when a typed entry becomes invalid', async () => {
    await openSignedIn();
    await ready();
    await screen.findByRole('region', { name: 'Inventory' });

    type('Minimum days', '-5');
    fireEvent.blur(screen.getByLabelText('Minimum days'));

    expect(screen.getByText(FIX)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Inventory' })).not.toBeInTheDocument();
  });

  /** jsdom never reports unreadable text, so the control is told to. */
  function enterUnreadable(label: string) {
    const input = screen.getByLabelText(label);
    Object.defineProperty(input, 'validity', { configurable: true, value: { badInput: true } });
    fireEvent.input(input, { target: { value: '' } });
  }

  it('shows results again on going back to where an unreadable entry was typed', async () => {
    await openSignedIn();
    await ready();
    enterUnreadable('Minimum days');
    expect(await screen.findByText(FIX)).toBeInTheDocument();

    choose('Make', 'Kia');
    await screen.findByRole('region', { name: 'Inventory' });
    await back();

    expect(address()).toBe('/');
    expect(await screen.findByRole('region', { name: 'Inventory' })).toBeInTheDocument();
    expect(screen.queryByText(FIX)).not.toBeInTheDocument();
  });

  it('shows results again once the controls are replaced after a failure', async () => {
    await openSignedIn();
    await ready();
    enterUnreadable('Minimum days');
    expect(await screen.findByText(FIX)).toBeInTheDocument();

    mock.fail('INTERNAL', 'facets');
    window.dispatchEvent(new Event('focus'));
    await screen.findByText('The filters could not be loaded.');
    mock.clear();
    press('Try again');

    await ready();
    expect(await screen.findByRole('region', { name: 'Inventory' })).toBeInTheDocument();
    expect(screen.queryByText(FIX)).not.toBeInTheDocument();
  });

  it.each(['abc', '0', '-2', '1.5', '1234567890'])(
    'shows the first page for page=%s and ignores unknown parameters',
    async (value) => {
      const requests = recordRequests();
      await openSignedIn(`/?page=${value}&sort=price`);

      await screen.findByText(/^Page 1 of 2/);
      expect(inventoryRequests(requests)).toEqual(['GET /inventory']);
    },
  );
});
