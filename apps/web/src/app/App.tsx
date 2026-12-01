import { BrowserRouter, useRoutes } from 'react-router';
import { routeTable } from './routes';
import { SessionProvider } from './session';

function Screens() {
  return useRoutes(routeTable);
}

export function App() {
  return (
    // Without transitions, a new session and its address change are shown together.
    <BrowserRouter useTransitions={false}>
      <SessionProvider>
        <Screens />
      </SessionProvider>
    </BrowserRouter>
  );
}
