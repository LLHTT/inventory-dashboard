import { meSchema } from '@inventory/contracts';
import { cleanup, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { nextAddress } from '../src/app/nextAddress';
import { apiGet, apiPost, forgetSession, setCsrfToken } from '../src/shared/api';
import { address, fillSignIn, open, openSignedIn, press, recordRequests, signIn } from './helpers';
import { mock } from './setup';

const CHANNEL = 'inventory-session';
const NORTH = /Northside Motors|N-HOLD/;
const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
const HOUR = 60 * 60 * 1000;

/** Whether the pattern is on the page at any moment from now until stopped. */
function watchFor(pattern: RegExp) {
  let seen = false;
  const look = () => (seen ||= pattern.test(document.body.textContent ?? ''));
  const observer = new MutationObserver(look);
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  return () => {
    look();
    observer.disconnect();
    return seen;
  };
}

describe('sign-in and sign-out (against the mock)', () => {
  it('AC-22: shows sign-in and requests no store data without a session (simulated)', async () => {
    const requests = recordRequests();
    open('/');

    expect(await screen.findByLabelText('Sign-in name')).toBeInTheDocument();
    expect(address()).toBe('/login?next=%2F');
    expect(requests.filter((request) => !request.includes('/auth/'))).toEqual([]);
    expect(document.body).not.toHaveTextContent(NORTH);
  });

  it('returns to the address first asked for', async () => {
    open('/?make=Honda&minDays=91');
    await fillSignIn('manager.a');

    expect(await heading('Northside Motors')).toBeInTheDocument();
    expect(address()).toBe('/?make=Honda&minDays=91');
  });

  it.each([
    ['a wrong password', 'manager.a'],
    ['an unknown name', 'nobody'],
  ])('gives the same message for %s', async (_case, name) => {
    open('/login');
    await fillSignIn(name, 'wrong');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The sign-in name or password is not correct.',
    );
    expect(address()).toBe('/login');
  });

  it('says to wait after too many attempts', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await apiPost('/auth/login', meSchema, {
        body: { loginIdentifier: 'manager.a', password: 'wrong' },
      }).catch(() => {});
    }
    open('/login');
    await fillSignIn('manager.a');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many attempts. Wait 15 minutes and try again.',
    );
  });

  it('asks for both fields and sends nothing without them', async () => {
    const requests = recordRequests();
    open('/login');
    await screen.findByLabelText('Sign-in name');
    press('Sign in');

    expect(screen.getByLabelText('Sign-in name')).toHaveAccessibleDescription(
      'Enter your sign-in name.',
    );
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
    expect(requests.filter((request) => request.startsWith('POST'))).toEqual([]);
  });

  it('shows a failure that is not about the credentials', async () => {
    mock.fail('INTERNAL', 'login');
    open('/login');
    await fillSignIn('manager.a');

    expect(await screen.findByRole('alert')).toHaveTextContent('Sign-in failed. Try again.');
  });

  it('stays signed in after a reload and can still sign out', async () => {
    open('/');
    await fillSignIn('manager.a');
    await heading('Northside Motors');
    cleanup();
    forgetSession();
    open('/');

    await heading('Northside Motors');
    press('Sign out');

    expect(await screen.findByLabelText('Sign-in name')).toBeInTheDocument();
    expect(address()).toBe('/login');
  });

  it('AC-22: shows no data after sign-out, also on going back (simulated)', async () => {
    await openSignedIn();
    await screen.findByRole('region', { name: 'Inventory' });
    press('Sign out');
    await screen.findByLabelText('Sign-in name');
    const seen = watchFor(NORTH);
    const requests = recordRequests();

    window.history.pushState(null, '', '/?page=2');
    window.dispatchEvent(new PopStateEvent('popstate'));

    await waitFor(() => expect(address()).toBe('/login?next=%2F%3Fpage%3D2'));
    await screen.findByLabelText('Sign-in name');
    expect(seen()).toBe(false);
    expect(requests.filter((request) => !request.includes('/auth/'))).toEqual([]);
    await expect(apiGet('/auth/me', meSchema)).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
  });

  it('AC-22: discards everything when the session has ended (simulated)', async () => {
    await openSignedIn('/?make=Toyota');
    await screen.findByRole('region', { name: 'Inventory' });

    mock.advance(9 * HOUR);
    window.dispatchEvent(new Event('focus'));

    expect(await screen.findByLabelText('Sign-in name')).toBeInTheDocument();
    expect(address()).toBe('/login?next=%2F%3Fmake%3DToyota');
    expect(document.body).not.toHaveTextContent(NORTH);
  });

  it('shows the next manager nothing of the previous store', async () => {
    await openSignedIn();
    await screen.findByRole('region', { name: 'Inventory' });
    press('Sign out');
    await screen.findByLabelText('Sign-in name');
    const seen = watchFor(NORTH);

    await fillSignIn('manager.b');

    await heading('Harbor Auto');
    await screen.findByRole('region', { name: 'Inventory' });
    await screen.findByText('Every received row was imported.');
    expect(seen()).toBe(false);
  });

  it('follows a sign-in as another manager in another tab', async () => {
    await openSignedIn();
    await screen.findByRole('region', { name: 'Inventory' });
    const tab = new BroadcastChannel(CHANNEL);

    await signIn('manager.b');
    tab.postMessage('changed');

    await heading('Harbor Auto');
    await screen.findByRole('region', { name: 'Inventory' });
    expect(document.body).not.toHaveTextContent(NORTH);
    tab.close();
  });

  it('drops the filters of one manager when another takes over', async () => {
    await openSignedIn('/?make=Toyota&maxDays=200');
    await screen.findByRole('region', { name: 'Inventory' });
    const tab = new BroadcastChannel(CHANNEL);

    await signIn('manager.b');
    tab.postMessage('changed');

    await heading('Harbor Auto');
    expect(address()).toBe('/');
    tab.close();
  });

  it.each([
    ['manager.a', 'Northside Motors', '/?make=Toyota'],
    ['manager.b', 'Harbor Auto', '/'],
  ])('after expiry shows %s the address that is theirs to see', async (name, store, expected) => {
    await openSignedIn('/?make=Toyota');
    await screen.findByRole('region', { name: 'Inventory' });
    mock.advance(9 * HOUR);
    window.dispatchEvent(new Event('focus'));

    await fillSignIn(name);

    await heading(store);
    await screen.findByRole('region', { name: 'Inventory' });
    expect(address()).toBe(expected);
  });

  it('keeps the sign-in and sign-out buttons in place while they work', async () => {
    mock.delay(60_000, 'login');
    open('/login');
    await fillSignIn('manager.a');

    await screen.findByText('Signing in…');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled();
  });

  it('follows a sign-out in another tab', async () => {
    await openSignedIn();
    await screen.findByRole('region', { name: 'Inventory' });
    const tab = new BroadcastChannel(CHANNEL);
    const { csrfToken } = await apiGet('/auth/me', meSchema);

    await fetchLogout(csrfToken);
    tab.postMessage('changed');

    expect(await screen.findByLabelText('Sign-in name')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(NORTH);
    tab.close();
  });

  it('tells the other tabs when it signs out', async () => {
    await openSignedIn();
    await screen.findByRole('region', { name: 'Inventory' });
    const tab = new BroadcastChannel(CHANNEL);
    const told = new Promise((resolve) => (tab.onmessage = resolve));

    press('Sign out');

    await expect(told).resolves.toBeDefined();
    tab.close();
  });

  it('stays signed in and says so when sign-out fails', async () => {
    mock.fail('INTERNAL', 'logout');
    await openSignedIn();
    await screen.findByRole('region', { name: 'Inventory' });
    press('Sign out');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sign-out failed. You are still signed in.',
    );
    expect(address()).toBe('/');
  });

  it('offers a retry, not the sign-in screen, when the session cannot be checked', async () => {
    await signIn();
    mock.fail('INTERNAL', 'me');
    open('/');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your session could not be checked.',
    );
    expect(address()).toBe('/');
    expect(document.body).not.toHaveTextContent(NORTH);
    mock.clear();
    press('Try again');

    expect(await heading('Northside Motors')).toBeInTheDocument();
  });

  it('sends a signed-in manager away from the sign-in screen', async () => {
    await openSignedIn('/login?next=%2F%3Fpage%3D2');

    await heading('Northside Motors');
    expect(address()).toBe('/?page=2');
  });

  it('shows the dashboard instead of an address outside the app', async () => {
    open('/login?next=%2F%2Fevil.example%2Fpath');
    await fillSignIn('manager.a');

    await heading('Northside Motors');
    expect(address()).toBe('/');
  });

  it('shows sign-in for a return address that cannot be read', async () => {
    open('/login?next=%2F%2F');
    await fillSignIn('manager.a');

    await heading('Northside Motors');
    expect(address()).toBe('/');
  });

  it('shows that there is nothing at an unknown address', async () => {
    await openSignedIn('/nothing/here');

    expect(await heading('Page not found')).toBeInTheDocument();
    press('Go to the dashboard');
    expect(await heading('Northside Motors')).toBeInTheDocument();
  });

  it('keeps the anti-forgery token out of the address, storage and cookies', async () => {
    open('/');
    await fillSignIn('manager.a');
    await screen.findByRole('region', { name: 'Inventory' });
    const { csrfToken } = await apiGet('/auth/me', meSchema);
    const stored = JSON.stringify({ ...localStorage, ...sessionStorage });

    expect(stored).not.toContain(csrfToken);
    expect(document.cookie).not.toContain(csrfToken);
    expect(window.location.href).not.toContain(csrfToken);
  });
});

/** Signs out as another tab would: with the token, outside this app instance. */
async function fetchLogout(csrfToken: string) {
  setCsrfToken(csrfToken);
  await apiPost('/auth/logout', null);
}

describe('return address', () => {
  it.each([
    ['/', '/'],
    ['/?make=Kia&page=2', '/?make=Kia&page=2'],
    ['/design-system', '/design-system'],
    [null, '/'],
    ['', '/'],
    ['https://evil.example/', '/'],
    ['//evil.example/', '/'],
    ['/\\evil.example/', '/'],
    ['/\t/evil.example/', '/'],
    ['/.//evil.example/', '/'],
    ['javascript:alert(1)', '/'],
    ['//', '/'],
    ['///', '/'],
    ['/\\', '/'],
    ['//a:b', '/'],
    ['/login', '/'],
    ['/login?next=%2F', '/'],
  ])('reads %j as %j', (next, expected) => {
    expect(nextAddress(next)).toBe(expected);
  });
});
