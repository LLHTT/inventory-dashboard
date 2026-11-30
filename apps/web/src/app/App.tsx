import { HealthScreen } from '../features/health';
import { Gallery } from './gallery/Gallery';
import { Providers } from './providers';

export function App() {
  // The only second address. Phase 4 adds the router with the real screens.
  if (window.location.pathname === '/design-system') return <Gallery />;

  return (
    <Providers>
      <HealthScreen />
    </Providers>
  );
}
