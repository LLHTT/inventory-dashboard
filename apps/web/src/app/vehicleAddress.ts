/** The vehicle screen, keeping the dashboard's query to return to. */
export const vehicleLink = (search: string) => (id: string) => ({
  to: `/vehicles/${id}`,
  state: { search },
});

/** The dashboard as it was left, from the state of the history entry. Never elsewhere. */
export function dashboardAddress(state: unknown): string {
  const search = (state as { search?: unknown } | null)?.search;
  return typeof search === 'string' && search.startsWith('?') ? `/${search}` : '/';
}
