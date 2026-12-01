import { useLocation } from 'react-router';
import { SignOutButton } from '../features/auth';
import { DqPanel } from '../features/data-quality';
import { InventorySection, SyncStatus, useInventoryView } from '../features/inventory';
import { useConfig } from '../shared/config';
import { PageLayout } from '../shared/design-system/ui';
import { region } from '../shared/query';
import { useSignedIn } from './signedIn';
import { useSignOutRedirect } from './useSignOutRedirect';
import { vehicleLink } from './vehicleAddress';

export function DashboardPage() {
  const { store } = useSignedIn();
  const config = region(useConfig());
  const view = useInventoryView();
  const signedOut = useSignOutRedirect();
  const { search } = useLocation();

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
      <InventorySection view={view} config={config} vehicleLink={vehicleLink(search)} />
      <DqPanel />
    </PageLayout>
  );
}
