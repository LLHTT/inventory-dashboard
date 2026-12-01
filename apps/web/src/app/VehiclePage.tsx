import { useLocation, useParams } from 'react-router';
import { SignOutButton } from '../features/auth';
import { useRefreshInventory } from '../features/inventory';
import { useVehicleView, VehicleSection } from '../features/vehicle';
import { useConfig } from '../shared/config';
import { PageLayout, TextLink } from '../shared/design-system/ui';
import { region } from '../shared/query';
import { useSignedIn } from './signedIn';
import { useSignOutRedirect } from './useSignOutRedirect';
import { dashboardAddress } from './vehicleAddress';

function Vehicle({ id }: { id: string }) {
  const { store } = useSignedIn();
  const config = region(useConfig());
  const view = useVehicleView(id);
  const signedOut = useSignOutRedirect();
  const refreshInventory = useRefreshInventory();
  const { state } = useLocation();

  return (
    <PageLayout
      title={view.title}
      meta={
        <>
          <p className="text-sm">{store.name}</p>
          <SignOutButton onSignedOut={signedOut} />
        </>
      }
    >
      <div>
        <TextLink to={dashboardAddress(state)}>Back to dashboard</TextLink>
      </div>
      {view.missing ? (
        <p>There is no vehicle at this address.</p>
      ) : (
        <VehicleSection
          view={view}
          config={config}
          timeZone={store.timezone}
          // AR-11: the list shows the current action.
          onActionLogged={() => void refreshInventory()}
        />
      )}
    </PageLayout>
  );
}

export function VehiclePage() {
  const { id = '' } = useParams();
  // A draft and a save result belong to one vehicle.
  return <Vehicle key={id} id={id} />;
}
