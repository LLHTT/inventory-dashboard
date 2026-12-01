# Mock API

This package **simulates** the backend for the frontend delivery. It gives **no security or data integrity guarantee**: all data and checks run in your browser, where anyone can read and change them. Criteria verified against it are labelled simulated.

All stores, people, vehicles and VINs are synthetic.

## Demo accounts

| Sign-in name | Password | Store |
|---|---|---|
| `manager.a` | `demo-password` | Northside Motors |
| `manager.b` | `demo-password` | Harbor Auto |

The password is not a secret and protects nothing.

## Try it in the browser

Run `pnpm dev`, open the app, sign in with a demo account and open a vehicle from the list. To call the routes directly, use the developer tools console. A new sign-in there replaces the one the app holds:

```js
await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ loginIdentifier: 'manager.a', password: 'demo-password' }),
});
const { csrfToken } = await (await fetch('/api/auth/me')).json();
const { items } = await (await fetch('/api/inventory?minDays=91')).json();

await fetch(`/api/vehicles/${items[0].id}/actions`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-csrf-token': csrfToken },
  body: JSON.stringify({ actionCode: 'UNDER_REVIEW' }),
});
await (await fetch(`/api/vehicles/${items[0].id}`)).json();
```

Routes and shapes are in [`packages/contracts`](../contracts/src/routes.ts).

## Demo controls

`window.inventoryMock` exists only while the mock runs.

| Call | Effect |
|---|---|
| `inventoryMock.delay(3000)` | Delays every route by 3 seconds |
| `inventoryMock.delay(3000, 'inventory')` | Delays one route |
| `inventoryMock.fail('INTERNAL')` | Every route answers with that error; nothing is written |
| `inventoryMock.fail('RATE_LIMITED', 'login')` | One route fails |
| `inventoryMock.clear()` | Turns delays and errors off |
| `inventoryMock.reset()` | Removes the mock data this browser holds for the current address, signs out and reloads |

Delays and errors survive a reload until cleared. No control edits or deletes a single record.

## Data and time

- Signed-in state and logged actions are kept in `localStorage`, under keys starting `inventory-mock:`. Other browsers do not see them, and each address, including the port, keeps its own.
- The business date stays at 27 November 2026, so days in stock do not change. Sessions (8 idle hours) and the sign-in limit (5 attempts in 15 minutes) follow real time.
- A logged action may carry an `Idempotency-Key` header: the same key and content answer with the event already saved, other content with `IDEMPOTENCY_CONFLICT`.
- If the stored data cannot be read, routes answer with an error that asks for a reset. Nothing is discarded until you reset.

## In tests

Import `server` and `mock` from `@inventory/mock-api/node`. In the web app, only `test/setup.ts` may do so.
