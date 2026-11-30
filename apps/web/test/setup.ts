import '@testing-library/jest-dom/vitest';
import { mock, server } from '@inventory/mock-api/node';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';

// Tests override handlers through this export, so only this file imports the mock.
export { server };

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  mock.reset();
});
afterAll(() => server.close());
