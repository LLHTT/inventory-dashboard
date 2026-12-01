import type { RouteId } from '@inventory/contracts';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { open, openSignedIn, press, signIn, type } from './helpers';
import { mock } from './setup';
import { details, idOf } from './vehicleHelpers';

/** The retry button of the region that shows `message`. */
async function retryOf(message: string) {
  const text = await screen.findByText(message);
  return text.parentElement!.querySelector('button')!;
}

/** Presses a focused "Try again" and waits for its error to go. */
async function retry(message: string) {
  const button = await retryOf(message);
  button.focus();
  mock.clear();
  fireEvent.click(button);
  await waitFor(() => expect(screen.queryByText(message)).not.toBeInTheDocument());
}

const expectFocusKept = () => {
  expect(document.activeElement).not.toBe(document.body);
  expect(document.activeElement?.isConnected).toBe(true);
};

describe('focus around "Try again" (against the mock)', () => {
  it.each<[RouteId, string]>([
    ['inventory', 'The figures could not be loaded.'],
    ['inventory', 'The inventory could not be loaded.'],
    ['facets', 'The filters could not be loaded.'],
    ['dataQuality', 'The data quality list could not be loaded.'],
    ['me', 'Your session could not be checked.'],
  ])('stays on the screen when %s is retried: %s', async (route, message) => {
    await signIn();
    mock.fail('INTERNAL', route);
    open('/');
    await retry(message);

    await screen.findByRole('region', { name: 'Inventory' });
    expectFocusKept();
  });

  it('stays on the screen when the sign-in check is retried', async () => {
    mock.fail('INTERNAL', 'me');
    open('/login');
    await retry('Your session could not be checked.');

    await screen.findByLabelText('Sign-in name');
    expectFocusKept();
  });

  it('stays on the screen when a vehicle is retried', async () => {
    await signIn();
    const id = await idOf('N-DAY91');
    mock.fail('INTERNAL', 'vehicle');
    open(`/vehicles/${id}`);
    await retry('The vehicle could not be loaded.');

    await details();
    expectFocusKept();
  });

  it('stays when an automatic refresh replaces the focused button', async () => {
    mock.fail('INTERNAL', 'dataQuality');
    await openSignedIn();
    const message = 'The data quality list could not be loaded.';
    (await retryOf(message)).focus();
    mock.clear();
    fireEvent(window, new Event('focus'));

    await waitFor(() => expect(screen.queryByText(message)).not.toBeInTheDocument());
    expectFocusKept();
  });

  it('moves to the error when the session check fails, and stays afterwards', async () => {
    await openSignedIn();
    await screen.findByRole('region', { name: 'Inventory' });
    const field = screen.getByLabelText('Minimum days');
    field.focus();
    mock.fail('INTERNAL', 'me');
    fireEvent(window, new Event('focus'));

    const error = await screen.findByText('Your session could not be checked.');
    expect(document.activeElement).toContainElement(error);
    mock.clear();
    press('Try again');
    await waitFor(() =>
      expect(screen.queryByText('Your session could not be checked.')).not.toBeInTheDocument(),
    );
    await screen.findByLabelText('Minimum days');
    await screen.findByRole('region', { name: 'Inventory' });
    expectFocusKept();
  });

  it('keeps a typed filter focused through an ordinary refresh', async () => {
    await openSignedIn();
    await screen.findByRole('region', { name: 'Inventory' });
    screen.getByLabelText('Minimum days').focus();
    type('Minimum days', '9');
    fireEvent(window, new Event('focus'));

    await screen.findByRole('region', { name: 'Inventory' });
    expect(screen.getByLabelText('Minimum days')).toHaveFocus();
  });
});
