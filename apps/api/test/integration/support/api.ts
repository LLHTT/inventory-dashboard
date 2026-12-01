// The whole API on the test database, with the seed loaded.
import { loginResponseSchema, meSchema, type PolicyConfig } from '@inventory/contracts';
import type { Clock } from '../../../src/shared/clock';
import { composeDependencies } from '../../../src/app/composition';
import { logOptions } from '../../../src/app/plugins/logging';
import { buildServer, type ServerDependencies } from '../../../src/app/server';
import { openConnection } from '../../../src/shared/db/connection';
import type { TestDatabase } from './database';

export const SECRET = 'a-test-secret-of-32-characters-or-more';
export const PASSWORD = 'demo-password';
export const A = 'manager.a';
export const B = 'manager.b';
export type Manager = typeof A | typeof B;
export const other = (manager: Manager): Manager => (manager === A ? B : A);

export interface ApiOptions {
  clock?: Clock;
  policy?: PolicyConfig;
}

export async function startApi(
  database: TestDatabase,
  change: (dependencies: ServerDependencies) => ServerDependencies = (same) => same,
  options: ApiOptions = {},
) {
  const connection = openConnection(database.url);
  const lines: string[] = [];
  const app = await buildServer(
    change({
      ...composeDependencies({
        db: connection.db,
        ...options,
        settings: {
          SESSION_SECRET: SECRET,
          COOKIE_SECURE: false,
          TRUSTED_PROXY: undefined,
        },
      }),
      ping: () => Promise.resolve(),
      trustedProxy: '127.0.0.1',
      logger: logOptions('trace', { write: (line) => void lines.push(line) }),
    }),
  );

  const login = (loginIdentifier: string, password = PASSWORD, cookie?: string) =>
    app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { loginIdentifier, password },
      cookies: cookie ? { sid: cookie } : undefined,
    });

  /** A signed-in manager: the session cookie, the token and who they are. */
  async function signIn(manager: Manager) {
    const response = await login(manager);
    const account = loginResponseSchema.parse(response.json());
    const cookie = response.cookies.find((entry) => entry.name === 'sid')?.value ?? '';
    const me = await app.inject({ url: '/api/auth/me', cookies: { sid: cookie } });
    return { ...account, cookie, token: meSchema.parse(me.json()).csrfToken };
  }

  return {
    app,
    login,
    signIn,
    /** Everything logged so far. */
    logs: () => lines.join(''),
    logLines: () => lines.map((line) => JSON.parse(line) as Record<string, unknown>),
    connection,
    async close() {
      await app.close();
      await connection.close().catch(() => {});
    },
  };
}

export type TestApi = Awaited<ReturnType<typeof startApi>>;
