import { healthStatusSchema } from '@inventory/contracts';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { apiGet } from '../src/shared/api';
import { server } from './setup';

describe('API client', () => {
  it('reports the HTTP status and the envelope code', async () => {
    server.use(
      http.get('*/api/health', () =>
        HttpResponse.json(
          { error: { code: 'NOT_FOUND', message: 'missing', requestId: 'r1' } },
          { status: 404 },
        ),
      ),
    );

    await expect(apiGet('/health', healthStatusSchema)).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      code: 'NOT_FOUND',
    });
  });
});
