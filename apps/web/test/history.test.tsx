import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { address, open, openSignedIn, signIn, tableRows, type } from './helpers';
import { details, follow } from './vehicleHelpers';

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });

/** Another tab signs in as a manager and tells this one. */
async function takeOver(manager: 'manager.a' | 'manager.b') {
  await signIn(manager);
  const tab = new BroadcastChannel('inventory-session');
  tab.postMessage('changed');
  return tab;
}

/** Manager A leaves a filtered dashboard behind a vehicle in the history. */
async function filteredThenVehicle() {
  const view = await openSignedIn('/?make=Honda');
  await tableRows();
  type('Minimum days', '91');
  await waitFor(() => expect(address()).toBe('/?make=Honda&minDays=91'));
  await tableRows();
  follow('N-DAY91');
  await details();
  return view;
}

describe('history entries of another manager (against the mock)', () => {
  it('drops the filters of every earlier entry for the next manager', async () => {
    await filteredThenVehicle();
    const tab = await takeOver('manager.b');
    await screen.findByText('Harbor Auto');

    window.history.back();
    await heading('Harbor Auto');
    await waitFor(() => expect(address()).toBe('/'));
    window.history.back();
    await waitFor(() => expect(address()).toBe('/'));
    tab.close();
  });

  it('still knows whose entries they are after a reload', async () => {
    const view = await filteredThenVehicle();
    const tab = await takeOver('manager.b');
    await screen.findByText('Harbor Auto');
    view.unmount();
    // A reload: the same history, and nothing left in memory.
    open(address());
    await screen.findByText('Harbor Auto');

    window.history.back();
    await heading('Harbor Auto');
    await waitFor(() => expect(address()).toBe('/'));
    tab.close();
  });

  it('keeps a manager their own filters on going back', async () => {
    await filteredThenVehicle();
    window.history.back();

    await heading('Northside Motors');
    expect(address()).toBe('/?make=Honda&minDays=91');
  });
});
