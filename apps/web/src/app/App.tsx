import { HealthScreen } from '../features/health';
import { Providers } from './providers';

export function App() {
  return (
    <Providers>
      <HealthScreen />
    </Providers>
  );
}
