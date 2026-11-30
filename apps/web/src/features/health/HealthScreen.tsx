import { useHealth } from './useHealth';

/** Placeholder that proves the path from screen to mock. Phase 4 replaces it. */
export function HealthScreen() {
  const { data, isPending, isError } = useHealth();

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-6">
      <h1 className="text-2xl font-semibold">Intelligent Inventory Dashboard</h1>
      <p>This placeholder reads its status from a mock API.</p>
      {isError ? (
        <p role="alert">The API status could not be loaded.</p>
      ) : (
        <p role="status">{isPending ? 'Loading API status…' : `API status: ${data.status}`}</p>
      )}
    </main>
  );
}
