import { healthStatusSchema, meSchema } from '@inventory/contracts';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import {
  apiGet,
  apiPost,
  forgetSession,
  onUnauthenticated,
  setCsrfToken,
} from '../src/shared/api';
import { signIn } from './helpers';
import { mock, server } from './setup';

const respondWith = (resolver: Parameters<typeof http.get>[1]) =>
  server.use(http.get('*/api/health', resolver));

const envelope = (code: string, status: number) =>
  HttpResponse.json({ error: { code, message: 'boom', requestId: 'r1' } }, { status });

describe('API client', () => {
  it('returns data that matches the contract', async () => {
    await expect(apiGet('/health', healthStatusSchema)).resolves.toEqual({ status: 'ok' });
  });

  it('reports the HTTP status and the envelope code', async () => {
    respondWith(() => envelope('NOT_FOUND', 404));

    await expect(apiGet('/health', healthStatusSchema)).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      code: 'NOT_FOUND',
    });
  });

  it.each([
    ['an error without the envelope', () => new HttpResponse('down', { status: 503 })],
    ['a body that breaks the contract', () => HttpResponse.json({ status: 'degraded' })],
    ['a network failure', () => HttpResponse.error()],
  ])('rejects %s and returns no response data', async (_case, resolver) => {
    respondWith(resolver);

    const failure = await apiGet('/health', healthStatusSchema).catch((error: unknown) => error);

    expect(failure).toMatchObject({ name: 'ApiError', code: undefined });
    expect(String(failure)).not.toMatch(/degraded|down/);
  });

  it('sends the token it holds on a POST, and none once the session is forgotten', async () => {
    const sent: (string | null)[] = [];
    server.use(
      http.post('*/api/auth/logout', ({ request }) => {
        sent.push(request.headers.get('x-csrf-token'));
        return new HttpResponse(null, { status: 204 });
      }),
    );

    setCsrfToken('token-1');
    await expect(apiPost('/auth/logout', null)).resolves.toBeNull();
    forgetSession();
    await apiPost('/auth/logout', null);

    expect(sent).toEqual(['token-1', null]);
  });

  it('ends a real session with the token of that session', async () => {
    await signIn();
    const { csrfToken } = await apiGet('/auth/me', meSchema);

    await expect(apiPost('/auth/logout', null)).rejects.toMatchObject({ code: 'CSRF' });
    setCsrfToken(csrfToken);
    await expect(apiPost('/auth/logout', null)).resolves.toBeNull();
  });

  it('reports a missing session, but not refused credentials', async () => {
    const listener = vi.fn();
    const remove = onUnauthenticated(listener);

    await expect(signInWith('wrong')).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(listener).not.toHaveBeenCalled();

    await expect(apiGet('/auth/me', meSchema)).rejects.toMatchObject({
      code: 'UNAUTHENTICATED',
    });
    expect(listener).toHaveBeenCalledTimes(1);

    await expect(
      apiPost('/auth/logout', null, { reportUnauthenticated: false }),
    ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(listener).toHaveBeenCalledTimes(1);
    remove();
  });

  it('ignores a missing session reported for an earlier one', async () => {
    const listener = vi.fn();
    const remove = onUnauthenticated(listener);
    mock.delay(20, 'me');

    const late = apiGet('/auth/me', meSchema);
    forgetSession();

    await expect(late).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(listener).not.toHaveBeenCalled();
    remove();
  });
});

const signInWith = (password: string) =>
  apiPost('/auth/login', meSchema, { body: { loginIdentifier: 'manager.a', password } });
