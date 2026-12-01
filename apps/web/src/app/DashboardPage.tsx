import { useNavigate } from 'react-router';
import { SignOutButton } from '../features/auth';
import { DqPanel } from '../features/data-quality';
import { InventorySection, SyncStatus, useInventoryView } from '../features/inventory';
import { useConfig } from '../shared/config';
import { PageLayout } from '../shared/design-system/ui';
import { region } from '../shared/query';
import { useSession } from './session';
import { useSignedIn } from './signedIn';

export function DashboardPage() {
  const { store } = useSignedIn();
  const config = region(useConfig());
  const view = useInventoryView();
  const navigate = useNavigate();
  const { renew } = useSession();

  function signedOut() {
    void navigate('/login', { replace: true });
    renew();
  }

  return (
    <PageLayout
      title={store.name}
      meta={
        <>
          <SyncStatus view={view} config={config} timeZone={store.timezone} />
          <SignOutButton onSignedOut={signedOut} />
        </>
      }
    >
      <InventorySection view={view} config={config} />
      <DqPanel />
    </PageLayout>
  );
}
