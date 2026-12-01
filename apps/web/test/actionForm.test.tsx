import { logActionResponseSchema, type PolicyConfig } from '@inventory/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, renderHook, screen, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { describe, expect, it, vi, type MockInstance } from 'vitest';
import policy from '../../../config/app.config.json';
import { useRefreshInventory } from '../src/features/inventory';
import { apiPost } from '../src/shared/api';
import { press, recordRequests, tableRows, tile, type } from './helpers';
import { mock } from './setup';
import {
  choose,
  details,
  follow,
  history,
  offered,
  openVehicle,
  saveButton,
} from './vehicleHelpers';

const config = policy as PolicyConfig;
const saved = () => screen.findByText('Action saved.');
const posts = (requests: string[]) =>
  requests.filter((request) => request.startsWith('POST /vehicles'));

async function log(label: string, note = '') {
  choose(label);
  type('Note (optional)', note);
  press('Save action');
  await saved();
}

/** An action logged outside the open screen, as from another tab. */
const logElsewhere = (id: string, actionCode: string) =>
  apiPost(`/vehicles/${id}/actions`, logActionResponseSchema, { body: { actionCode } });

describe('logging an action (against the mock)', () => {
  it('offers the active actions with none chosen, and explains the chosen one', async () => {
    await openVehicle('N-DAY91');

    expect(screen.getByLabelText('Action')).toHaveValue('');
    expect(offered()).toEqual(['Choose an action', ...config.actions.map(({ label }) => label)]);
    choose('Under Review');
    expect(screen.getByText(config.actions[5]!.definition)).toBeInTheDocument();
    type('Note (optional)', 'abc');
    expect(screen.getByText('3 of 1,000 characters')).toBeInTheDocument();
  });

  it('AC-26: adds an event, keeps the earlier one and shows the new action (simulated)', async () => {
    await openVehicle('N-DAY91');
    await log('Under Review', 'First look');
    const [first] = await history();
    mock.advance(60_000);
    await log('Price Reduction Planned');

    await waitFor(async () => expect(await history()).toHaveLength(2));
    expect((await history())[1]).toEqual(first);
    expect((await history())[0]?.['Action']).toBe('Price Reduction Planned');
    expect((await details())['Current action']).toBe('Price Reduction Planned');
  });

  it('clears the form and moves the focus to the result', async () => {
    await openVehicle('N-DAY91');
    await log('Under Review', 'Line one\nLine two');

    expect(screen.getByLabelText('Action')).toHaveValue('');
    expect(screen.getByLabelText('Note (optional)')).toHaveValue('');
    expect(screen.getByRole('group', { name: 'Save status' })).toHaveFocus();
    expect((await history())[0]?.['Note']).toBe('Line one\nLine two');
    choose('No Action');
    expect(screen.queryByText('Action saved.')).not.toBeInTheDocument();
  });

  it('stores no note for blank text, and takes the same action again', async () => {
    await openVehicle('N-DAY91');
    await log('Under Review', '   ');
    await log('Under Review');

    await waitFor(async () => expect(await history()).toHaveLength(2));
    expect((await history()).map((event) => event['Note'])).toEqual(['—No value', '—No value']);
  });

  it('AC-08: makes a new action current and keeps the previous stay label (simulated)', async () => {
    await openVehicle('N-PREVIOUS');
    await log('Under Review');

    expect((await details())['Current action']).toBe('Under Review');
    expect((await history()).map((event) => event['Action'])).toEqual([
      'Under Review',
      'Wholesale CandidatePrevious stay',
    ]);
  });

  it('AC-25: offers no form on a vehicle that is not aging (simulated)', async () => {
    await openVehicle('N-DAY90');

    expect(screen.getByText('Actions can be logged only on aging vehicles.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Action')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save action' })).not.toBeInTheDocument();
  });

  it('AC-25: offers no form on a vehicle in transit (simulated)', async () => {
    await openVehicle('N-TRANSIT');

    expect(screen.queryByLabelText('Action')).not.toBeInTheDocument();
  });

  it('AC-29: does not offer an inactive action (simulated)', async () => {
    mock.setConfig({
      ...config,
      actions: config.actions.map((action) => ({
        ...action,
        active: action.code !== 'HOLD_FOR_CUSTOMER',
      })),
    });
    await openVehicle('N-DAY91');

    expect(offered()).not.toContain('Hold for Customer');
    expect(offered()).toContain('Under Review');
  });

  it.each(['N-NOVIN', 'N-SHORTVIN', 'N-DUP1'])(
    'AC-31: saves an action for %s despite its VIN (simulated)',
    async (stock) => {
      await openVehicle(stock);
      await log('Under Review');

      expect(await history()).toHaveLength(1);
      expect((await details())['Current action']).toBe('Under Review');
    },
  );

  it('AC-31: leaves the other vehicle with the same VIN without the event (simulated)', async () => {
    const { view } = await openVehicle('N-DUP1');
    await log('Under Review');
    view.unmount();
    await openVehicle('N-DUP2');

    expect(screen.getByText('No actions have been logged for this vehicle.')).toBeInTheDocument();
  });

  it('AC-36: shows the new action on the list, in the same order and figures (simulated)', async () => {
    const { id } = await openVehicle('N-DAY91');
    await logElsewhere(id, 'UNDER_REVIEW');
    mock.advance(60_000);
    follow('Back to dashboard');
    const before = await tableRows();
    const figures = await tile('Aging vehicles');
    const value = await tile('Aging value');
    expect(before.find((row) => row['Stock number'] === 'N-DAY91')?.['Current action']).toBe(
      'Under Review',
    );

    follow('N-DAY91');
    await details();
    await log('Price Reduction Planned');
    follow('Back to dashboard');

    await waitFor(async () =>
      expect(
        (await tableRows()).find((row) => row['Stock number'] === 'N-DAY91')?.['Current action'],
      ).toBe('Price Reduction Planned'),
    );
    expect((await tableRows()).map((row) => row['Stock number'])).toEqual(
      before.map((row) => row['Stock number']),
    );
    expect(await tile('Aging vehicles')).toBe(figures);
    expect(await tile('Aging value')).toBe(value);
  });

  it('keeps both events when another one was logged meanwhile, without a warning', async () => {
    const { id } = await openVehicle('N-DAY91');
    await logElsewhere(id, 'WHOLESALE_CANDIDATE');
    mock.advance(60_000);
    await log('Under Review');

    expect((await history()).map((event) => event['Action'])).toEqual([
      'Under Review',
      'Wholesale Candidate',
    ]);
    expect((await details())['Current action']).toBe('Under Review');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('one save per submission (against the mock)', () => {
  it('C-43: creates one event however often the button is pressed', async () => {
    await openVehicle('N-DAY91');
    const requests = recordRequests();
    mock.delay(200, 'logAction');
    choose('Under Review');
    const button = saveButton();
    const form = button.closest('form')!;
    fireEvent.click(button);
    // Before the screen is redrawn, so the button is not yet disabled.
    fireEvent.click(button);
    fireEvent.submit(form);

    await waitFor(() => expect(saveButton()).toBeDisabled());
    expect(screen.getByLabelText('Action')).toBeDisabled();
    expect(screen.getByLabelText('Note (optional)')).toBeDisabled();
    expect(screen.getByText('Saving…', { selector: 'p' })).toBeInTheDocument();
    fireEvent.click(saveButton());
    fireEvent.submit(form);

    await saved();
    expect(posts(requests)).toHaveLength(1);
    expect(await history()).toHaveLength(1);
    expect(saveButton()).toBeEnabled();
  });

  it('C-43: stays disabled after leaving and returning during a save', async () => {
    await openVehicle('N-DAY91');
    const requests = recordRequests();
    mock.delay(600, 'logAction');
    choose('Under Review');
    press('Save action');
    follow('Back to dashboard');
    await tableRows();
    follow('N-DAY91');
    await details();

    expect(saveButton()).toBeDisabled();
    fireEvent.submit(saveButton().closest('form')!);
    await waitFor(() => expect(saveButton()).toBeEnabled(), { timeout: 3000 });
    expect(posts(requests)).toHaveLength(1);
    await waitFor(async () => expect(await history()).toHaveLength(1));
  });
});

describe('the callback to the app (against the mock)', () => {
  // The list reads again on its next visit anyway, so only the call itself can show this.
  const refreshes = (spy: MockInstance<QueryClient['invalidateQueries']>) =>
    spy.mock.calls.filter(([filters]) => String(filters?.queryKey) === 'inventory');

  it('has the app refresh the inventory once after a save', async () => {
    await openVehicle('N-DAY91');
    const spy = vi.spyOn(QueryClient.prototype, 'invalidateQueries');
    await log('Under Review');

    expect(refreshes(spy)).toHaveLength(1);
    spy.mockRestore();
  });

  it('does not refresh the inventory after a failed save', async () => {
    await openVehicle('N-DAY91');
    const spy = vi.spyOn(QueryClient.prototype, 'invalidateQueries');
    mock.fail('INTERNAL', 'logAction');
    choose('Under Review');
    press('Save action');
    await screen.findByRole('alert');

    expect(refreshes(spy)).toEqual([]);
    spy.mockRestore();
  });

  it('marks the inventory data as out of date', () => {
    const client = new QueryClient();
    client.setQueryData(['inventory', 'page', ''], {});
    const { result } = renderHook(() => useRefreshInventory(), {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client }, children),
    });
    act(() => void result.current());

    expect(client.getQueryState(['inventory', 'page', ''])?.isInvalidated).toBe(true);
  });
});
