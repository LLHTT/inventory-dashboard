import { loginResponseSchema } from '@inventory/contracts';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { delay } from 'msw/utils/delay';
import { http, HttpResponse } from 'msw/http';
import { App } from '../src/app/App';
import { apiPost } from '../src/shared/api';
import { server } from './setup';

export type Manager = 'manager.a' | 'manager.b';

/** Starts a session in the mock, as another tab or an earlier visit would have. */
export const signIn = (loginIdentifier: Manager = 'manager.a') =>
  apiPost('/auth/login', loginResponseSchema, {
    body: { loginIdentifier, password: 'demo-password' },
  });

export function open(path = '/') {
  window.history.replaceState(null, '', path);
  return render(<App />);
}

export async function openSignedIn(path = '/') {
  await signIn();
  return open(path);
}

export const address = () => window.location.pathname + window.location.search;

/** Every API request made from now on, as "GET /inventory?make=Kia". */
export function recordRequests(): string[] {
  const requests: string[] = [];
  server.events.on('request:start', ({ request }) => {
    const url = new URL(request.url);
    requests.push(`${request.method} ${url.pathname.replace('/api', '')}${url.search}`);
  });
  return requests;
}

/** A table as one record per row, by column header. */
export async function tableRows(caption = 'Inventory') {
  const region = await screen.findByRole('region', { name: caption });
  const headers = within(region)
    .getAllByRole('columnheader')
    .map((header) => header.textContent ?? '');
  return within(region)
    .getAllByRole('row')
    .slice(1)
    .map((row) => {
      const cells = within(row).getAllByRole('cell');
      return Object.fromEntries(
        headers.map((header, index) => [header, cells[index]?.textContent ?? '']),
      );
    });
}

/** The text of one KPI tile, without its label. */
export async function tile(label: string) {
  const group = await screen.findByRole('group', { name: label });
  return (group.textContent ?? '').slice(label.length);
}

export const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

export const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

export async function fillSignIn(loginIdentifier: string, password = 'demo-password') {
  await screen.findByLabelText('Sign-in name');
  type('Sign-in name', loginIdentifier);
  type('Password', password);
  press('Sign in');
}

type Route = 'auth/me' | 'config' | 'inventory' | 'inventory/facets' | 'data-quality';

export function never(route: Route) {
  server.use(
    http.get(`*/api/${route}`, async () => {
      await delay('infinite');
      return new HttpResponse();
    }),
  );
}

export function answer(route: Route, body: Record<string, unknown>) {
  server.use(http.get(`*/api/${route}`, () => HttpResponse.json(body)));
}
