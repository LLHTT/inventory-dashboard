import { dataQualitySchema, dqCodeSchema } from '@inventory/contracts';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { apiGet } from '../src/shared/api';
import { answer, openSignedIn, recordRequests, tableRows, tile } from './helpers';

const VEHICLES = 'Vehicles with data-quality problems';
const EXCEPTIONS = 'Rows not imported';
const named = async (stock: string) => {
  const found = (await tableRows(VEHICLES)).find((entry) => entry['Stock number'] === stock);
  if (!found) throw new Error(`No panel entry ${stock}.`);
  return found;
};

describe('data-quality panel (against the mock)', () => {
  it('AC-13: lists every vehicle with each of its codes (simulated)', async () => {
    await openSignedIn();
    const rows = await tableRows(VEHICLES);
    const received = await apiGet('/data-quality', dataQualitySchema);

    expect(rows).toHaveLength(received.vehicles.length);
    received.vehicles.forEach((vehicle, index) => {
      for (const code of vehicle.dqCodes) {
        expect(rows[index]?.['Problems'], `${vehicle.stockNumber}`).toContain(`(${code})`);
      }
    });
    // The seed holds one record for each code.
    const shown = rows.map((entry) => entry['Problems']).join();
    for (const code of dqCodeSchema.options) expect(shown).toContain(`(${code})`);
  });

  it.each([
    ['N-NOVIN', 'Missing VIN (MISSING_VIN)', 'Missing VIN'],
    ['N-SHORTVIN', 'Invalid VIN (INVALID_VIN)', 'Invalid VIN'],
    ['N-DUP1', 'Duplicate VIN (DUPLICATE_VIN)', 'Duplicate VIN'],
    ['N-DUP2', 'Duplicate VIN (DUPLICATE_VIN)', 'Duplicate VIN'],
  ])('AC-13: names the VIN problem of %s as the table marks it (simulated)', async (...args) => {
    const [stock, problem, mark] = args;
    await openSignedIn('/?minDays=95&maxDays=112');

    expect((await named(stock))['Problems']).toContain(problem);
    const listed = (await tableRows()).find((entry) => entry['Stock number'] === stock);
    expect(listed?.['VIN']).toContain(mark);
  });

  it('AC-16: lists a vehicle without a date and does not count it as aging (simulated)', async () => {
    await openSignedIn('/?make=Toyota&model=Corolla');
    const rows = await tableRows();

    expect((await named('N-NODATE'))['Problems']).toContain(
      'No entry date (MISSING_IN_STOCK_SINCE)',
    );
    expect(rows.find((entry) => entry['Stock number'] === 'N-NODATE')).toMatchObject({
      'Days in stock': '—No value',
      Aging: '',
    });
    const aging = rows.filter((entry) => entry['Aging'] === 'Aging').length;
    expect(await tile('Aging vehicles')).toBe(String(aging));
  });

  it('lists each row that was not imported, with its reason and what was received', async () => {
    await openSignedIn();
    const rows = await tableRows(EXCEPTIONS);

    expect(rows.map((entry) => entry['Reason']).sort()).toEqual([
      'The row could not be read (UNPARSEABLE_ROW)',
      'The row names another store (STORE_MISMATCH)',
    ]);
    expect(rows.map((entry) => entry['Received row']).join()).toMatch(/N-BROKEN.*|X-900/);
    for (const entry of rows) expect(entry['Received row']).not.toBe('');
  });

  it('names a vehicle without a stock number or VIN by its received row', async () => {
    answer('data-quality', {
      vehicles: [
        {
          id: '70000000-0000-4000-8000-000000000002',
          stockNumber: null,
          vin: null,
          make: null,
          model: null,
          status: 'in_stock',
          dqCodes: ['MISSING_VIN', 'MISSING_MAKE_MODEL'],
          rawRow: 'north,,,,,2023',
        },
      ],
      importExceptions: [],
    });
    await openSignedIn();

    expect((await tableRows(VEHICLES))[0]?.['Stock number']).toBe('Received row: north,,,,,2023');
    expect(screen.getByText('Every received row was imported.')).toBeInTheDocument();
  });

  it('says when there is no problem', async () => {
    answer('data-quality', { vehicles: [], importExceptions: [] });
    await openSignedIn();

    expect(
      await screen.findByText('No vehicle has a data-quality problem.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Every received row was imported.')).toBeInTheDocument();
  });

  it('lists every problem whatever the filters are', async () => {
    const requests = recordRequests();
    await openSignedIn('/?make=Nothing');
    const rows = await tableRows(VEHICLES);
    const received = await apiGet('/data-quality', dataQualitySchema);

    expect(rows).toHaveLength(received.vehicles.length);
    expect(requests.filter((request) => request.startsWith('GET /data-quality?'))).toEqual([]);
  });
});
