import { setupWorker } from 'msw/browser';
import { HttpNetworkFrame } from 'msw/experimental';
import { createClock } from './clock';
import { loadPolicy } from './config';
import { createMock } from './createMock';
import { seed } from './seed';
import { localStore } from './storage';

export async function startWorker(): Promise<void> {
  const instance = createMock({
    storage: localStore(window.localStorage),
    clock: createClock(),
    policy: loadPolicy(),
    seed,
  });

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
