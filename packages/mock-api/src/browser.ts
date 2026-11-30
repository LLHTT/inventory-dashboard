import type { ErrorCode, RouteId } from '@inventory/contracts';
import { setupWorker } from 'msw/browser';
import { HttpNetworkFrame } from 'msw/experimental';
import { createClock } from './clock';
import { loadPolicy } from './config';
import { createMock } from './createMock';
import { seed } from './seed';
import { localStore } from './storage';

/** Demo controls, used from the browser's developer tools. */
interface DemoControls {
  delay(milliseconds: number, routeId?: RouteId): void;
  fail(code: ErrorCode, routeId?: RouteId): void;
  clear(): void;
  /** Restores the seeded data, signs out and reloads the page. */
  reset(): void;
}

declare global {
  interface Window {
    inventoryMock?: DemoControls;
  }
}

export async function startWorker(): Promise<void> {
  const instance = createMock({
    storage: localStore(window.localStorage),
    clock: createClock(),
    policy: loadPolicy(),
    seed,
  });

  const { delay, fail, clear } = instance.controls;
  window.inventoryMock = {
    delay,
    fail,
    clear,
    reset() {
      instance.context.records.clear();
      window.location.reload();
    },
  };

  await setupWorker(...instance.handlers).start({
    // An unmocked API call is a bug. Assets and other requests pass through.
    onUnhandledFrame({ frame, defaults }) {
      if (
        frame instanceof HttpNetworkFrame &&
        new URL(frame.data.request.url).pathname.startsWith('/api/')
      ) {
        defaults.error();
      }
    },
  });
}
