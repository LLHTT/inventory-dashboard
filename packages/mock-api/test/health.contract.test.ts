import { healthStatusSchema } from '@inventory/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { server } from '../src/node';

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

describe('health route (simulated by the mock)', () => {
  it('answers 200 with a body that matches the contract', async () => {
    const response = await fetch('http://localhost/api/health');

    expect(response.status).toBe(200);
    expect(healthStatusSchema.parse(await response.json())).toEqual({ status: 'ok' });
  });
});
