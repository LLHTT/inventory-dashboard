import type { HealthStatus } from '@inventory/contracts';
import { http, HttpResponse } from 'msw/http';

export const handlers = [
  http.get('*/api/health', () => HttpResponse.json<HealthStatus>({ status: 'ok' })),
];
