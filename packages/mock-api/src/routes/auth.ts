import { loginRequestSchema, type LoginResponse, type Me } from '@inventory/contracts';
import { HttpResponse } from 'msw/http';
import { recordActivity } from '../activity';
import type { Resolver, SeedStore, SeedUser } from '../context';
import { MockError } from '../errors';
import { readBody } from '../request';
import { countSignInAttempt, endSession, startSession } from '../session';
import { signedIn } from './session';

async function digest(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

const account = (user: SeedUser, store: SeedStore): LoginResponse => ({
  user: { id: user.id, loginIdentifier: user.loginIdentifier, displayName: user.displayName },
  store: { id: store.id, name: store.name, timezone: store.timezone },
});

export const login: Resolver = async (context, { request }) => {
  const { loginIdentifier, password } = await readBody(request, loginRequestSchema);
  countSignInAttempt(context, loginIdentifier);
  const passwordDigest = await digest(password);
  const user = context.seed.users.find((entry) => entry.loginIdentifier === loginIdentifier);
  const store = context.seed.stores.find((entry) => entry.id === user?.storeId);
  // One answer for an unknown user and a wrong password.
  if (!user || !store || user.passwordDigest !== passwordDigest) {
    throw new MockError('INVALID_CREDENTIALS');
  }
  startSession(context, user);
  try {
    recordActivity(context, { storeId: store.id, userId: user.id }, 'login');
  } catch (error) {
    endSession(context);
    throw error;
  }
  return HttpResponse.json(account(user, store));
};

export const logout: Resolver = (context) => {
  endSession(context);
  return new HttpResponse(null, { status: 204 });
};

export const me: Resolver = (context, input) => {
  const { session, data } = signedIn(context, input);
  return HttpResponse.json<Me>({
    ...account(data.user, data.store),
    csrfToken: session.csrfToken,
  });
};
