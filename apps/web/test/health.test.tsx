import { render, screen } from '@testing-library/react';
import { delay } from 'msw/utils/delay';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { App } from '../src/app/App';
import { server } from './setup';

function respondWith(resolver: Parameters<typeof http.get>[1]) {
  server.use(http.get('*/api/health', resolver));
}

describe('placeholder screen (against the mock)', () => {
  it('shows loading, then the status from the mock', async () => {
    render(<App />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading API status…');
    expect(await screen.findByText('API status: ok')).toBeInTheDocument();
  });

  it('keeps showing loading while the route does not answer', async () => {
    respondWith(async () => {
      await delay('infinite');
      return HttpResponse.json({ status: 'ok' });
    });
    render(<App />);

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.getByRole('status')).toHaveTextContent('Loading API status…');
  });

  it.each([
    [
      'an error with the shared envelope',
      () =>
        HttpResponse.json(
          { error: { code: 'INTERNAL', message: 'boom', requestId: 'r1' } },
          { status: 500 },
        ),
    ],
    ['an error without the envelope', () => new HttpResponse('down', { status: 503 })],
    ['a body that breaks the contract', () => HttpResponse.json({ status: 'degraded' })],
    ['a network failure', () => HttpResponse.error()],
  ])('shows an error and no response data for %s', async (_case, resolver) => {
    respondWith(resolver);
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The API status could not be loaded.',
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/degraded|boom|down/);
  });
});
