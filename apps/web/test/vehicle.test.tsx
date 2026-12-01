import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import policy from '../../../config/app.config.json';
import { apiGet } from '../src/shared/api';
import { vehicleDetailSchema, type PolicyConfig } from '@inventory/contracts';
import { address, open, openSignedIn, press, recordRequests, signIn, tableRows } from './helpers';
import { mock, server } from './setup';
import { details, follow, history, idOf, openVehicle } from './vehicleHelpers';

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const config = policy as PolicyConfig;

describe('vehicle details (against the mock)', () => {
  it('shows what was received about an aging vehicle', async () => {
    await openVehicle('N-DAY91');

    expect(await details()).toEqual({
      'Stock number': 'N-DAY91',
      VIN: expect.stringMatching(/^SYNTH/),
      Make: 'Honda',
      Model: 'Accord',
      'Model year': '2023',
      'Inventory type': 'Used',
      Status: 'In stock',
      'Received status': 'available',
      'List price': '$24,400.00',
      'In stock since': 'Aug 28, 2026',
      'Days in stock': '91',
      'Aging start date': 'Nov 27, 2026',
      Aging: 'Aging',
      'Current action': '—No value',
    });
    expect(await heading('Vehicle N-DAY91')).toBeInTheDocument();
    expect(screen.getByText('Northside Motors')).toBeInTheDocument();
    expect(screen.getByText('No actions have been logged for this vehicle.')).toBeInTheDocument();
  });

  it('AC-02: shows day 0 and an aging start date 91 days later (simulated)', async () => {
    await openVehicle('N-DAY0');

    expect(await details()).toMatchObject({
      'In stock since': 'Nov 27, 2026',
      'Days in stock': '0',
      'Aging start date': 'Feb 26, 2027',
      Aging: '',
    });
  });

  it('AC-08: shows an event of an earlier stay and no current action (simulated)', async () => {
    await openVehicle('N-PREVIOUS');

    expect((await details())['Current action']).toBe('—No value');
    expect((await history()).map((event) => event['Action'])).toEqual([
      'Wholesale CandidatePrevious stay',
    ]);
  });

  it('AC-27: shows action, note, user and time of every event (simulated)', async () => {
    await openVehicle('N-FRESH');

    expect((await details())['Aging']).toBe('');
    expect(await history()).toEqual([
      {
        'Date and time': expect.stringMatching(/^Nov 17, 2026.+[A-Z]{2,}/),
        Action: 'Promotion/Marketing Push',
        Note: '—No value',
        User: 'Alex Morgan',
      },
    ]);
  });

  it('AC-27: lists events newest first with their notes (simulated)', async () => {
    await openVehicle('N-SHARED');

    expect((await history()).map((event) => [event['Action'], event['Note']])).toEqual([
      ['Price Reduction Planned', 'Compare with similar listings first.'],
      ['Under Review', '—No value'],
    ]);
    expect((await details())['Current action']).toBe('Price Reduction Planned');
  });

  it('AC-29: keeps the label of an action that is now inactive (simulated)', async () => {
    mock.setConfig({
      ...config,
      actions: config.actions.map((action) => ({
        ...action,
        active: action.code !== 'PRICE_REDUCTION_PLANNED',
      })),
    });
    await openVehicle('N-SHARED');

    expect((await history())[0]?.['Action']).toBe('Price Reduction Planned');
    expect((await details())['Current action']).toBe('Price Reduction Planned');
  });

  it('shows a sold vehicle without history or form', async () => {
    await openVehicle('N-SOLD');

    expect((await details())['Status']).toBe('Sold');
    expect(screen.getByText('This vehicle is sold.')).toBeInTheDocument();
    expect(screen.getByText('History of sold vehicles is not shown.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Action history' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Action')).not.toBeInTheDocument();
  });

  it('shows the received status when it is not recognised', async () => {
    await openVehicle('N-UNKNOWN');

    expect(await details()).toMatchObject({
      Status: '—No value',
      'Received status': 'at auction',
    });
  });

  it('shows every missing value as no value', async () => {
    await signIn();
    const id = await idOf('N-DAY91');
    const found = await apiGet(`/vehicles/${id}`, vehicleDetailSchema);
    const empty = {
      ...found.vehicle,
      stockNumber: null,
      vin: null,
      vinFlag: 'missing',
      make: null,
      model: null,
      modelYear: null,
      inventoryType: null,
      status: null,
      listPrice: null,
      inStockSince: null,
      daysInStock: null,
      agingStartDate: null,
      isAging: false,
    };
    server.use(
      http.get('*/api/vehicles/:id', () =>
        HttpResponse.json({ ...found, vehicle: empty, sourceStatus: null, canLogAction: false }),
      ),
    );
    open(`/vehicles/${id}`);
    const shown = await details();

    expect(shown['VIN']).toBe('Missing VIN');
    for (const [field, value] of Object.entries(shown)) {
      if (field !== 'VIN' && field !== 'Aging') expect(value, field).toBe('—No value');
    }
    expect(await heading('Vehicle')).toBeInTheDocument();
  });
});

describe('moving between the list and a vehicle (against the mock)', () => {
  it('opens a row and returns to the same filters and page', async () => {
    await openSignedIn('/?minDays=1&page=2');
    const [first] = await tableRows();
    follow(first!['Stock number']!);
    await details();

    expect(address()).toMatch(/^\/vehicles\//);
    follow('Back to dashboard');
    expect((await tableRows())[0]).toEqual(first);
    expect(address()).toBe('/?minDays=1&page=2');
  });

  it('returns to the unfiltered dashboard after a direct visit', async () => {
    await openVehicle('N-DAY91');
    follow('Back to dashboard');
    await tableRows();

    expect(address()).toBe('/');
  });

  it('AC-23: shows another store vehicle as not found (simulated)', async () => {
    await signIn('manager.b');
    const foreign = await idOf('H-001');
    await signIn('manager.a');
    open(`/vehicles/${foreign}`);

    expect(await heading('Vehicle not found')).toBeInTheDocument();
    expect(screen.getByText('There is no vehicle at this address.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('H-001');
    follow('Back to dashboard');
    await tableRows();
  });

  it("does not return the next manager to the earlier one's filters", async () => {
    await openSignedIn('/?make=Honda&minDays=91');
    await tableRows();
    follow('N-DAY91');
    await details();
    // Another tab signs in as manager B and tells this one.
    await signIn('manager.b');
    const channel = new BroadcastChannel('inventory-session');
    channel.postMessage('changed');

    await heading('Vehicle not found');
    channel.close();
    await screen.findByText('Harbor Auto');
    follow('Back to dashboard');
    await tableRows();
    expect(address()).toBe('/');
  });

  it('shows an unknown vehicle the same way', async () => {
    await openSignedIn('/vehicles/70000000-0000-4000-8000-000000000099');

    expect(await heading('Vehicle not found')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it.each(['any', '%2E%2E%2Fauth%2Fme'])('sends no request for the address %s', async (text) => {
    const requests = recordRequests();
    await openSignedIn(`/vehicles/${text}`);

    expect(await heading('Vehicle not found')).toBeInTheDocument();
    await waitFor(() => expect(requests).toContain('GET /config'));
    expect(requests.filter((request) => request.includes('/vehicles'))).toEqual([]);
  });

  it('shows that there is nothing below a vehicle address', async () => {
    await openSignedIn('/vehicles/any/more');

    expect(await heading('Page not found')).toBeInTheDocument();
  });

  it('signs out from a vehicle', async () => {
    await openVehicle('N-DAY91');
    press('Sign out');

    expect(await screen.findByLabelText('Sign-in name')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
