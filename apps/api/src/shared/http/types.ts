// What the API adds to a request and to its session.
import type { LoginResponse } from '@inventory/contracts';
import type { RequestContext } from '../requestContext';

declare module 'fastify' {
  interface Session {
    userId?: string;
    storeId?: string;
  }
  interface FastifyRequest {
    /** Set on every route that needs a session. */
    signedIn: (LoginResponse & { context: RequestContext }) | null;
  }
  interface FastifyContextConfig {
    /** Needs no session. Without it a route is protected. */
    public?: boolean;
  }
}
