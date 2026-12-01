# ADR-0009: Mock API with MSW; business rules in `packages/domain`

**Status:** Accepted, 2026-11-30. Changes the domain placement in ADR-0007; defers ADR-0004. Use of the mock after the backend: ADR-0013.

**Context**
- This delivery implements the frontend only (constitution, Delivery Scope).
- The UI needs the API behaviour of `system-design.md` §4 for development, tests and the demo.
- Business rules need one definition (constitution X) that a future API can reuse.
- The SQL aging projection (ADR-0004) needs a database, which is deferred.

**Decision**
- **Mock:** MSW handlers in `packages/mock-api`, running in the browser for the app and in Node for tests. It implements the schemas in `packages/contracts`.
- **Rules:** pure functions in `packages/domain`, with folders `shared` (store date), `inventory` (aging, KPIs, row classification) and `actions` (current action). `inventory` and `actions` import only `shared` and their own folder. These replace the `domain/` folders inside the backend modules.
- **Boundary:** `web` never imports `domain`. It imports the mock only in `app/startMocks.ts` (`mock-api/browser`) and test setup (`mock-api/node`). `startMocks.ts` loads the mock with a dynamic `import()` when `VITE_API_MODE=mock`, which this delivery also sets in the production build.
- **Behaviour:** all routes and error codes, sessions, CSRF, cross-store 404, filtering, pagination and an append-only action log in browser storage.
- **Configuration:** the mock reads `config/app.config.json` and serves it through `GET /config`.
- **Data:** synthetic raw seed rows for two stores, classified by `domain`.
- **Session:** the mock keeps the current session in its own storage and sets no cookie, because outside a real browser MSW does not send mocked cookies back. The app sends credentials as it would to a real API, so it needs no change.
- **Time:** two injected clocks. Business time stays at the seed instant, so results are the same on any day. Elapsed time follows the real clock, so sessions expire and the sign-in limit lifts. A new event is dated after every stored one.
- **Routes:** `packages/contracts` holds a registry of every route; the mock's handlers are built from it, and tests compare the two.
- **Demo controls:** force latency and errors, and reset all synthetic data in browser storage (constitution II). They live in the mock, so the app UI does not depend on them.
- **Aging:** TypeScript is the only definition in this delivery. Before the API is built, either it or the SQL projection is retired.

**Alternatives**
- **Standalone mock server:** closer to a network API, but a second process to run and host.
- **Static JSON fixtures:** cannot react to filters or actions, and hand-computed KPIs would copy the rules.
- **Rules inside the mock:** a future API would have to move or copy them.

**Consequences**
- **Positive:** one command runs the app, and the production build can be hosted as static files.
- **Positive:** connecting a real API means turning the setting off and removing the mock. Feature code does not change.
- **Cost:** the mock reimplements API behaviour that the backend will implement again.
- **Limit:** the mock demonstrates UI behaviour only. It gives no security or data integrity guarantee, and criteria verified against it are labelled as simulated (constitution VII).
- **Limit:** a refetch shows only changes made in the same browser.
