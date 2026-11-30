// Shared by resolvers of protected routes.
import type { MockContext, ResolverInput } from '../context';
import { storeData } from '../data';
import { MockError } from '../errors';

/** The signed-in session and the data of its store. */
export function signedIn(context: MockContext, { session }: ResolverInput) {
  if (!session) throw new MockError('UNAUTHENTICATED');
  return { session, data: storeData(context, session) };
}
