import { Card, PageLayout, StateView } from '../../shared/design-system/ui';
import { useHealth } from './useHealth';

/** Placeholder that proves the path from screen to mock. Phase 4 replaces it. */
export function HealthScreen() {
  const { data, isPending, isError } = useHealth();

  return (
    <PageLayout title="Intelligent Inventory Dashboard">
      <p>This placeholder reads its status from a mock API.</p>
      {isPending ? (
        <StateView state="loading" message="Loading API status…" />
      ) : isError ? (
        <StateView state="error" message="The API status could not be loaded." />
      ) : (
        <Card>
          <p role="status">API status: {data.status}</p>
        </Card>
      )}
    </PageLayout>
  );
}
