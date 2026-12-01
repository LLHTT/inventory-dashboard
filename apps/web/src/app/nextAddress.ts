const HOME = '/';

/** The address to show after sign-in: only one of this app, else the dashboard. */
export function nextAddress(next: string | null): string {
  if (!next?.startsWith('/') || !URL.canParse(next, window.location.origin)) return HOME;
  const url = new URL(next, window.location.origin);
  if (url.origin !== window.location.origin) return HOME;
  // A path that starts with two slashes would be read as another host.
  if (url.pathname.startsWith('//') || url.pathname === '/login') return HOME;
  return url.pathname + url.search + url.hash;
}
