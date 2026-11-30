import { setupWorker } from 'msw/browser';
import { HttpNetworkFrame } from 'msw/experimental';
import { handlers } from './handlers';

const worker = setupWorker(...handlers);

export async function startWorker(): Promise<void> {
  await worker.start({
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
