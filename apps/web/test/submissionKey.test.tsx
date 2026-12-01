// One key for each submission, kept while the same content is retried.
import { screen } from '@testing-library/react';
import { describe, expect, it, onTestFinished } from 'vitest';
import { press, tableRows, type } from './helpers';
import { mock, server } from './setup';
import { choose, details, follow, openVehicle } from './vehicleHelpers';

/** The keys sent with each logged action. */
function recordKeys() {
  const keys: (string | null)[] = [];
  const listen = ({ request }: { request: Request }) => {
    if (request.method === 'POST' && request.url.includes('/actions')) {
      keys.push(request.headers.get('idempotency-key'));
    }
  };
  server.events.on('request:start', listen);
  onTestFinished(() => server.events.removeListener('request:start', listen));
  return keys;
}

const saved = () => screen.findByText('Action saved.');

async function failedSave() {
  mock.fail('INTERNAL', 'logAction');
  press('Save action');
  await screen.findByRole('alert');
  mock.clear();
}

describe('the key of a submission (against the mock)', () => {
  it('is sent again when the same content is retried', async () => {
    await openVehicle('N-DAY91');
    const keys = recordKeys();
    choose('Under Review');
    type('Note (optional)', 'abc');
    await failedSave();

    press('Save action');
    await saved();

    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(/^[\w-]{8,128}$/);
    expect(keys[1]).toBe(keys[0]);
  });

  it.each([
    ['note', () => type('Note (optional)', 'abcd')],
    ['action', () => choose('No Action')],
  ])('is new when the %s changed', async (_, change) => {
    await openVehicle('N-DAY91');
    const keys = recordKeys();
    choose('Under Review');
    type('Note (optional)', 'abc');
    await failedSave();

    change();
    press('Save action');
    await saved();

    expect(keys[1]).not.toBe(keys[0]);
  });

  it('is new after leaving the vehicle, also for the same content', async () => {
    await openVehicle('N-DAY91');
    const keys = recordKeys();
    choose('Under Review');
    await failedSave();

    follow('Back to dashboard');
    await tableRows();
    follow('N-DAY91');
    await details();
    choose('Under Review');
    press('Save action');
    await saved();

    expect(keys[1]).not.toBe(keys[0]);
  });

  it('is new after a save, also for the same content', async () => {
    await openVehicle('N-DAY91');
    const keys = recordKeys();
    for (let time = 0; time < 2; time += 1) {
      choose('Under Review');
      press('Save action');
      await saved();
    }

    expect(new Set(keys).size).toBe(2);
  });
});
