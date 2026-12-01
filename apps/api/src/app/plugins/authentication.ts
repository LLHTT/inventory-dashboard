// Authenticate once (ADR-0003): every route is protected unless it says it is public, and
// every write needs the anti-forgery token. Both come before the input is read.
import type { FastifyInstance } from 'fastify';
import type { Accounts } from '../../modules/auth';
import { ApiError } from '../../shared/http/apiError';
import '../../shared/http/types';

export function requireSessions(app: FastifyInstance, accounts: Accounts): void {
  app.decorateRequest('signedIn', null);

  app.addHook('onRoute', (route) => {
    const writes = [route.method].flat().some((method) => !['GET', 'HEAD'].includes(method));
    if (!writes || route.config?.public) return;
    const others = [route.onRequest ?? []].flat();
    route.onRequest = [...others, app.csrfProtection];
  });

  app.addHook('onRequest', async (request, reply) => {
    if (request.is404 || request.routeOptions.config.public) return;
    const { userId, storeId } = request.session;
    const account =
      userId && storeId ? await accounts.inStore({ storeId }).find(userId) : null;
    if (!account) {
      // A session whose account is gone is removed.
      if (userId) await request.session.destroy();
      request.log.warn(
        { event: 'auth.unauthenticated', method: request.method, route: request.routeOptions.url },
        'A request without a session was refused.',
      );
      throw new ApiError('UNAUTHENTICATED');
    }
    const context = {
      userId: account.user.id,
      storeId: account.store.id,
      storeTimeZone: account.store.timezone,
    };
    request.signedIn = { ...account, context };
    const log = request.log.child({ storeId: context.storeId, userId: context.userId });
    request.log = log;
    // The line that reports the answer names them too.
    reply.log = log;
  });
}
