// Cookie, server session, anti-forgery token and rate limit (ADR-0002).
import cookie from '@fastify/cookie';
import csrf from '@fastify/csrf-protection';
import rateLimit from '@fastify/rate-limit';
import session, { type SessionStore } from '@fastify/session';
import type { FastifyInstance } from 'fastify';

export const SESSION_COOKIE = 'sid';
export const IDLE_LIMIT_MS = 8 * 3_600_000;

export interface SessionSettings {
  store: SessionStore;
  secret: string;
  /** Sends the cookie over HTTPS only. */
  secure: boolean;
}

export async function registerSessions(app: FastifyInstance, settings: SessionSettings) {
  await app.register(cookie);
  // A route without a session, as health, must not read one: the store may be down.
  app.addHook('onRequest', async (request) => {
    if (request.routeOptions.config.sessionless) delete request.cookies[SESSION_COOKIE];
  });
  await app.register(session, {
    store: settings.store,
    secret: settings.secret,
    cookieName: SESSION_COOKIE,
    saveUninitialized: false,
    // Each request gives the session its full idle time again.
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: settings.secure,
      path: '/',
      maxAge: IDLE_LIMIT_MS,
    },
  });
  await app.register(csrf, {
    sessionPlugin: '@fastify/session',
    // The header only: the body is not read when the token is checked.
    getToken: (request) => request.headers['x-csrf-token'] as string | undefined,
  });
  // Only the routes that ask for it. The keys are short, so many fit.
  await app.register(rateLimit, { global: false, cache: 100_000 });
}
