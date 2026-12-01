import { vehicleDetailSchema, type ErrorCode, type PolicyConfig } from '@inventory/contracts';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { delay } from 'msw/utils/delay';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import policy from '../../../config/app.config.json';
import { apiGet, apiPost } from '../src/shared/api';
import { address, open, press, recordRequests, signIn, tableRows, type } from './helpers';
import { mock, server } from './setup';
import {
  choose,
  details,
  follow,
  history,
  idOf,
  offered,
  openVehicle,
  saveButton,
} from './vehicleHelpers';

const config = policy as PolicyConfig;
const UNKNOWN =
  'The action may or may not have been saved. Check the history before trying again.';

function draft() {
  choose('Under Review');
  type('Note (optional)', 'Keep me');
}

function expectDraft() {
  expect(screen.getByLabelText('Action')).toHaveValue('UNDER_REVIEW');
  expect(screen.getByLabelText('Note (optional)')).toHaveValue('Keep me');
}

const reads = (requests: string[]) =>
  requests.filter((request) => request.startsWith('GET /vehicles'));
const writes = (requests: string[]) =>
  requests.filter((request) => request.startsWith('POST /vehicles'));

describe('reading a vehicle (against the mock)', () => {
  it('shows loading and no values while it waits', async () => {
    await signIn();
    const id = await idOf('N-DAY91');
    mock.delay(10_000, 'vehicle');
    open(`/vehicles/${id}`);

    expect(await screen.findByText('Loading vehicle…')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Action')).not.toBeInTheDocument();
  });

  it.each(['vehicle', 'config'] as const)(
    'shows an error without values when the %s read fails, and retries',
    async (route) => {
      await signIn();
      const id = await idOf('N-DAY91');
      mock.fail('INTERNAL', route);
      open(`/vehicles/${id}`);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'The vehicle could not be loaded.',
      );
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Action')).not.toBeInTheDocument();
      mock.clear();
      press('Try again');
      expect((await details())['List price']).toBe('$24,400.00');
    },
  );
});

describe('an unusable entry (against the mock)', () => {
  it('asks for an action and sends nothing', async () => {
    await openVehicle('N-DAY91');
    const requests = recordRequests();
    type('Note (optional)', 'Keep me');
    press('Save action');

    expect(screen.getByLabelText('Action')).toHaveAccessibleDescription('Choose an action.');
    expect(screen.getByLabelText('Note (optional)')).toHaveValue('Keep me');
    expect(writes(requests)).toEqual([]);
  });

  it('refuses a long note without shortening it', async () => {
    await openVehicle('N-DAY91');
    const requests = recordRequests();
    choose('Under Review');
    type('Note (optional)', 'x'.repeat(1001));
    press('Save action');

    expect(screen.getByLabelText('Note (optional)')).toHaveAccessibleDescription(
      'The note is longer than 1,000 characters.',
    );
    expect(screen.getByLabelText('Note (optional)')).toHaveValue('x'.repeat(1001));
    expect(writes(requests)).toEqual([]);
  });

  it('accepts a note at the limit', async () => {
    await openVehicle('N-DAY91');
    choose('Under Review');
    type('Note (optional)', 'x'.repeat(1000));
    press('Save action');

    expect(await screen.findByText('Action saved.')).toBeInTheDocument();
  });
});

describe('a save that fails (against the mock)', () => {
  const envelope = (code: ErrorCode, status: number) =>
    HttpResponse.json({ error: { code, message: 'x', requestId: 'x' } }, { status });

  it.each([
    ['a failed token check', () => envelope('CSRF', 403), 'Not saved. Reload the page and try again.'],
    ['a refused request', () => envelope('VALIDATION', 422), 'Not saved. Try again.'],
    ['a server error', () => envelope('INTERNAL', 500), UNKNOWN],
    ['a lost answer', () => HttpResponse.error(), UNKNOWN],
    ['an unreadable success', () => HttpResponse.json({}, { status: 201 }), UNKNOWN],
    ['an answer without a code', () => new HttpResponse('Bad gateway', { status: 502 }), UNKNOWN],
  ])('keeps the entry after %s and does not retry', async (_, respond, message) => {
    await openVehicle('N-DAY91');
    server.use(http.post('*/api/vehicles/:id/actions', respond));
    const requests = recordRequests();
    draft();
    press('Save action');

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    await waitFor(() => expect(reads(requests)).toHaveLength(1));
    expectDraft();
    expect(saveButton()).toBeEnabled();
    expect(screen.queryByText('Action saved.')).not.toBeInTheDocument();
    expect(writes(requests)).toHaveLength(1);
  });

  it('clears the message when the entry is edited', async () => {
    await openVehicle('N-DAY91');
    mock.fail('INTERNAL', 'logAction');
    draft();
    press('Save action');
    await screen.findByRole('alert');
    type('Note (optional)', 'Changed');

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
  });

  it('says when the vehicle stopped being aging, and removes the form', async () => {
    await openVehicle('N-DAY91');
    mock.setConfig({ ...config, aging_threshold_days: 1000 });
    draft();
    press('Save action');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Not saved. This vehicle is no longer aging.',
    );
    expect(
      await screen.findByText('Actions can be logged only on aging vehicles.'),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Action')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('says when the action was retired, stops offering it and keeps the note', async () => {
    await openVehicle('N-DAY91');
    draft();
    mock.setConfig({
      ...config,
      actions: config.actions.map((action) => ({
        ...action,
        active: action.code !== 'UNDER_REVIEW',
      })),
    });
    press('Save action');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Not saved. This action can no longer be logged. Choose another.',
    );
    await waitFor(() => expect(offered()).not.toContain('Under Review'));
    expect(screen.getByLabelText('Action')).toHaveValue('');
    expect(screen.getByLabelText('Note (optional)')).toHaveValue('Keep me');
  });

  it('goes to sign-in, returning to the vehicle, when the session ended', async () => {
    const { id } = await openVehicle('N-DAY91');
    await apiPost('/auth/logout', null);
    draft();
    press('Save action');

    expect(await screen.findByLabelText('Sign-in name')).toBeInTheDocument();
    expect(address()).toBe(`/login?next=${encodeURIComponent(`/vehicles/${id}`)}`);
    expect(screen.queryByText('Action saved.')).not.toBeInTheDocument();
  });
});

describe('reading again (against the mock)', () => {
  it('keeps the entry through a failed read and its retry', async () => {
    await openVehicle('N-DAY91');
    draft();
    mock.fail('INTERNAL', 'vehicle');
    fireEvent(window, new Event('focus'));

    expect(await screen.findByRole('alert')).toHaveTextContent('The vehicle could not be loaded.');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    mock.clear();
    press('Try again');
    await details();
    expectDraft();
    expect(screen.getByText('No actions have been logged for this vehicle.')).toBeInTheDocument();
  });

  it('keeps the entry through a successful read', async () => {
    await openVehicle('N-DAY91');
    const requests = recordRequests();
    draft();
    fireEvent(window, new Event('focus'));

    await waitFor(() => expect(reads(requests)).toHaveLength(1));
    expectDraft();
    expect(screen.queryByText('Loading vehicle…')).not.toBeInTheDocument();
  });
});

describe('what a failure must not take away (against the mock)', () => {
  it('keeps the entry and the result through a failed session check', async () => {
    await openVehicle('N-DAY91');
    mock.fail('INTERNAL', 'logAction');
    draft();
    press('Save action');
    await screen.findByRole('alert');
    mock.fail('INTERNAL', 'me');
    fireEvent(window, new Event('focus'));

    expect(await screen.findByText('Your session could not be checked.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    mock.clear();
    press('Try again');
    await details();
    expectDraft();
    expect(screen.getByRole('alert')).toHaveTextContent(UNKNOWN);
  });

  it('tells how a save ended after leaving and returning', async () => {
    await openVehicle('N-DAY91');
    mock.delay(600, 'logAction');
    mock.fail('INTERNAL', 'logAction');
    draft();
    press('Save action');
    follow('Back to dashboard');
    await tableRows();
    follow('N-DAY91');
    await details();

    expect(saveButton()).toBeDisabled();
    expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toHaveTextContent(UNKNOWN);
    expect(saveButton()).toBeEnabled();
  });

  it('does not repeat a result that was already shown', async () => {
    await openVehicle('N-DAY91');
    draft();
    press('Save action');
    await screen.findByText('Action saved.');
    follow('Back to dashboard');
    await tableRows();
    follow('N-DAY91');
    await details();

    expect(screen.queryByText('Action saved.')).not.toBeInTheDocument();
  });

  it('shows once how a save ended while the screen was left', async () => {
    await openVehicle('N-DAY91');
    mock.delay(100, 'logAction');
    mock.fail('INTERNAL', 'logAction');
    draft();
    press('Save action');
    follow('Back to dashboard');
    await tableRows();
    await new Promise((resolve) => setTimeout(resolve, 300));
    mock.clear();
    follow('N-DAY91');
    await details();

    expect(screen.getByRole('alert')).toHaveTextContent(UNKNOWN);
    follow('Back to dashboard');
    await tableRows();
    follow('N-DAY91');
    await details();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('stays disabled after a failure until the history has been read again', async () => {
    await openVehicle('N-DAY91');
    mock.fail('INTERNAL', 'logAction');
    mock.delay(400, 'vehicle');
    const requests = recordRequests();
    draft();
    press('Save action');
    await waitFor(() => expect(reads(requests)).toHaveLength(1));

    expect(saveButton()).toBeDisabled();
    expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toHaveTextContent(UNKNOWN);
    expect(saveButton()).toBeEnabled();
  });

  it('asks for no store data while the session cannot be checked', async () => {
    await openVehicle('N-DAY91');
    mock.fail('INTERNAL', 'me');
    fireEvent(window, new Event('focus'));
    await screen.findByText('Your session could not be checked.');
    const requests = recordRequests();
    fireEvent(window, new Event('focus'));
    await waitFor(() => expect(requests).toContain('GET /auth/me'));
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(requests.filter((request) => !request.includes('/auth/'))).toEqual([]);
  });

  it('does not show a read from before the save as current after returning', async () => {
    const { id } = await openVehicle('N-DAY91');
    const before = await apiGet(`/vehicles/${id}`, vehicleDetailSchema);
    mock.delay(300, 'logAction');
    draft();
    press('Save action');
    follow('Back to dashboard');
    await tableRows();
    // The next read is answered from before the save, and arrives after it.
    server.use(
      http.get(
        '*/api/vehicles/:id',
        async () => {
          await delay(900);
          return HttpResponse.json(before);
        },
        { once: true },
      ),
    );
    follow('N-DAY91');

    await screen.findByText('Action saved.', {}, { timeout: 3000 });
    expect(await history()).toHaveLength(1);
  });

  it.each([
    ['a failed read', () => mock.fail('INTERNAL', 'vehicle')],
    [
      'a vehicle that stopped being aging',
      () => mock.setConfig({ ...config, aging_threshold_days: 1000 }),
    ],
  ])('keeps the focus on the screen when %s removes the form', async (_, change) => {
    await openVehicle('N-DAY91');
    screen.getByLabelText('Note (optional)').focus();
    change();
    fireEvent(window, new Event('focus'));

    await waitFor(() => expect(screen.queryByLabelText('Action')).not.toBeInTheDocument());
    expect(screen.getByRole('group', { name: 'Save status' })).toHaveFocus();
  });

  it('does not leave "saved" beside a refused new submission', async () => {
    await openVehicle('N-DAY91');
    draft();
    press('Save action');
    await screen.findByText('Action saved.');
    press('Save action');

    expect(await screen.findByText('Choose an action.')).toBeInTheDocument();
    expect(screen.queryByText('Action saved.')).not.toBeInTheDocument();
  });
});
