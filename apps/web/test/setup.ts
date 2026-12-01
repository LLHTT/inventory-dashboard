import '@testing-library/jest-dom/vitest';
import { mock, server } from '@inventory/mock-api/node';
import { focusManager } from '@tanstack/react-query';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';
import { forgetSession } from '../src/shared/api';

// Tests override handlers and drive the mock through these, so only this file imports it.
export { mock, server };

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  focusManager.setFocused(undefined);
  forgetSession();
  // History ownership is kept per tab; each test is a new one.
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
  server.events.removeAllListeners();
  server.resetHandlers();
  mock.reset();
});
afterAll(() => server.close());
