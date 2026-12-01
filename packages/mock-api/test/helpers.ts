import { loginResponseSchema, meSchema, routes, type RouteDefinition } from '@inventory/contracts';
import { setupServer } from 'msw/node';
import { afterEach, beforeEach } from 'vitest';
import { createClock } from '../src/clock';
import { loadPolicy } from '../src/config';
import type { Seed } from '../src/context';
import { createMock } from '../src/createMock';
import { seed as demoSeed } from '../src/seed';
import { memoryStore, PREFIX, type KeyValueStore } from '../src/storage';

export const PASSWORD = 'demo-password';
export const A = 'manager.a';
export const B = 'manager.b';
export type Manager = typeof A | typeof B;
export const other = (manager: Manager): Manager => (manager === A ? B : A);

export interface CallOptions {
  params?: Record<string, string>;
  query?: Record<string, string> | [string, string][];
  body?: unknown;
  /** Sent as text, to test input that is not JSON. */
  rawBody?: string;
  contentType?: string;
  token?: string;
  /** The idempotency key of a submission. */
  key?: string;
}

/** A mock of its own for each test file, started fresh before every test. */
export function useMock(options: { seed?: Seed; storage?: () => KeyValueStore } = {}) {
  let storage: KeyValueStore;
  let clock: ReturnType<typeof createClock>;
  let instance: ReturnType<typeof createMock>;
  let server: ReturnType<typeof setupServer>;

  /** A new mock on the current storage and clock, as after a page reload. */
  function start() {
    instance = createMock({ storage, clock, policy: loadPolicy(), seed: options.seed ?? demoSeed });
    server = setupServer(...instance.handlers);
    server.listen({ onUnhandledFrame: 'error' });
  }
  beforeEach(() => {
    storage = options.storage?.() ?? memoryStore();
    clock = createClock(() => 0);
    start();
  });
  afterEach(() => server.close());

  async function send(method: string, path: string, init: CallOptions = {}) {
    const url = new URL(`http://localhost/api${path}`);
    for (const [key, value] of Array.isArray(init.query)
      ? init.query
      : Object.entries(init.query ?? {})) {
      url.searchParams.append(key, value);
    }
    const body = init.rawBody ?? (init.body === undefined ? undefined : JSON.stringify(init.body));
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['content-type'] = init.contentType ?? 'application/json';
    if (init.token !== undefined) headers['x-csrf-token'] = init.token;
    if (init.key !== undefined) headers['idempotency-key'] = init.key;
    const response = await fetch(url, { method, headers, body });
    const text = await response.text();
    return { status: response.status, text, body: text ? (JSON.parse(text) as unknown) : null };
  }

  /** Calls a route of the registry and checks a success against its contract. */
  async function call(id: string, init: CallOptions = {}) {
    const route = (routes as Record<string, RouteDefinition>)[id];
    if (!route) throw new Error(`No route "${id}" in the registry.`);
    const path = route.path.replace(/:(\w+)/g, (_, name: string) => init.params?.[name] ?? '');
    const result = await send(route.method, path, init);
    if (result.status === route.status && route.response) route.response.parse(result.body);
    return result;
  }

  async function signIn(loginIdentifier: Manager) {
    const login = await call('login', { body: { loginIdentifier, password: PASSWORD } });
    const { user, store } = loginResponseSchema.parse(login.body);
    const { csrfToken } = meSchema.parse((await call('me')).body);
    return { user, store, token: csrfToken };
  }

  return {
    send,
    call,
    signIn,
    context: () => instance.context,
    controls: () => instance.controls,
    reload() {
      server.close();
      start();
    },
    setPolicy: (policy: ReturnType<typeof loadPolicy>) => instance.setPolicy(policy),
    clock: () => clock,
    storage: () => storage,
    /** Every stored record, to prove that nothing was written. */
    snapshot: () =>
      Object.fromEntries(
        storage
          .keys()
          .filter((key) => key.startsWith(PREFIX))
          .sort()
          .map((key) => [key, storage.get(key)]),
      ),
  };
}

export type TestMock = ReturnType<typeof useMock>;

export const errorCode = (body: unknown) =>
  (body as { error?: { code?: string } } | null)?.error?.code;
