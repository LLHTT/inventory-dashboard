import { useState } from 'react';
import { BrowserRouter, useRoutes } from 'react-router';
import { nameLoadedEntry } from './entryOwners';
import { routeTable } from './routes';
import { SessionProvider } from './session';

function Screens() {
  return useRoutes(routeTable);
}

export function App() {
  // Once, before the router reads the entry.
  useState(nameLoadedEntry);

  return (
    // Without transitions, a new session and its address change are shown together.
    <BrowserRouter useTransitions={false}>
      <SessionProvider>
        <Screens />
      </SessionProvider>
    </BrowserRouter>
  );
}
