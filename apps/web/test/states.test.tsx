import { focusManager } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { address, never, openSignedIn, recordRequests, type } from './helpers';
import { mock } from './setup';

const regions = {
  inventory: () => screen.queryByRole('region', { name: 'Inventory' }),
  tiles: () => screen.queryByRole('group', { name: 'Aging vehicles' }),
  filters: () => screen.queryByLabelText('Make'),
  panel: () => screen.queryByRole('region', { name: 'Rows not imported' }),
};

async function loaded() {
  await waitFor(() => {
    for (const [name, find] of Object.entries(regions)) {
      expect(find(), name).toBeInTheDocument();
    }
  });
}

const DATA = ['GET /config', 'GET /data-quality', 'GET /inventory', 'GET /inventory/facets'];
const dataRequests = (requests: string[]) =>
  requests.filter((request) => !request.includes('/auth/')).sort();

describe('data states (against the mock)', () => {
  it.each([
    ['inventory', ['Loading figures…', 'Loading inventory…'], ['inventory', 'tiles']],
    ['config', ['Loading figures…', 'Loading inventory…'], ['inventory', 'tiles']],
    ['inventory/facets', ['Loading filters…'], ['filters']],
    ['data-quality', ['Loading data quality…'], ['panel']],
  ] as const)('shows loading and no content while %s waits', async (route, messages, empty) => {
    never(route);
    await openSignedIn();

    for (const message of messages) {
      expect(await screen.findByText(message)).toHaveAttribute('role', 'status');
    }
    await waitFor(() => {
      const absent = new Set<string>(empty);
      for (const [name, find] of Object.entries(regions)) {
        if (absent.has(name)) expect(find(), name).not.toBeInTheDocument();
        else expect(find(), name).toBeInTheDocument();
      }
    });
  });

  it('shows that the session check is waiting, and nothing else', async () => {
    never('auth/me');
    await openSignedIn();

    expect(await screen.findByText('Checking your session…')).toHaveAttribute('role', 'status');
    expect(regions.filters()).not.toBeInTheDocument();
  });

  it.each([
    [
      'inventory',
      ['The figures could not be loaded.', 'The inventory could not be loaded.'],
      ['filters', 'panel'],
    ],
    ['facets', ['The filters could not be loaded.'], ['inventory', 'tiles', 'panel']],
    ['dataQuality', ['The data quality list could not be loaded.'], ['inventory', 'tiles']],
    [
      'config',
      ['The figures could not be loaded.', 'The inventory could not be loaded.'],
      ['filters', 'panel'],
    ],
  ] as const)('shows a failure of %s and recovers by retry', async (route, messages, working) => {
    mock.fail('INTERNAL', route);
    await openSignedIn();

    for (const message of messages) expect(await screen.findByText(message)).toBeInTheDocument();
    await waitFor(() => {
      for (const name of working) expect(regions[name](), name).toBeInTheDocument();
    });
    expect(screen.getAllByRole('alert')).toHaveLength(messages.length);

    mock.clear();
    // One retry repeats everything that region needs.
    fireEvent.click(screen.getAllByRole('button', { name: 'Try again' })[0]!);

    await loaded();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows no sync time or unformatted figure without the configuration', async () => {
    mock.fail('INTERNAL', 'config');
    await openSignedIn();

    await screen.findByText('The inventory could not be loaded.');
    expect(screen.queryByText(/Last synced at/)).not.toBeInTheDocument();
    expect(regions.tiles()).not.toBeInTheDocument();
  });

  it('replaces data with the error when a refresh fails', async () => {
    await openSignedIn();
    await loaded();
    mock.fail('INTERNAL', 'inventory');

    window.dispatchEvent(new Event('focus'));

    expect(await screen.findByText('The inventory could not be loaded.')).toBeInTheDocument();
    expect(regions.inventory()).not.toBeInTheDocument();
    expect(regions.tiles()).not.toBeInTheDocument();
    expect(screen.queryByText(/Last synced at/)).not.toBeInTheDocument();
    expect(regions.panel()).toBeInTheDocument();
  });

  it('never calls the data live', async () => {
    await openSignedIn();
    await loaded();

    expect(document.body.textContent).not.toMatch(/\blive\b|real[- ]?time/i);
  });
});

describe('refresh (against the mock)', () => {
  it('reads the data again every 60 seconds without clearing the screen', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await openSignedIn('/?page=2');
    await loaded();
    const requests = recordRequests();

    await vi.advanceTimersByTimeAsync(59_000);
    expect(dataRequests(requests)).toEqual([]);
    await vi.advanceTimersByTimeAsync(1_500);

    await waitFor(() =>
      expect(dataRequests(requests)).toEqual(
        DATA.map((entry) => (entry === 'GET /inventory' ? `${entry}?page=2` : entry)).sort(),
      ),
    );
    expect(requests).toContain('GET /auth/me');
    expect(regions.inventory()).toBeInTheDocument();
    expect(screen.queryByText(/^Loading/)).not.toBeInTheDocument();
    expect(address()).toBe('/?page=2');
  });

  it('reads the data again on returning to the window, keeping a typed entry', async () => {
    await openSignedIn();
    await loaded();
    const requests = recordRequests();

    type('Minimum days', '4');
    window.dispatchEvent(new Event('focus'));

    await waitFor(() => expect(dataRequests(requests)).toEqual(expect.arrayContaining(DATA)));
    expect(screen.getByLabelText('Minimum days')).toHaveValue(4);
  });

  it('does not refresh while the page is hidden', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await openSignedIn();
    await loaded();
    focusManager.setFocused(false);
    const requests = recordRequests();

    await vi.advanceTimersByTimeAsync(180_000);

    expect(requests).toEqual([]);
  });
});
