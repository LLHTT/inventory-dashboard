# ADR-0013: The mock stays, for frontend tests only

**Status:** Accepted, 2026-12-01. Changes the removal step that ADR-0009 and the frontend plan describe.

**Context**
- ADR-0009 expected the mock to be removed when a real API is connected.
- The web component, integration, browser, accessibility and visual tests run against the mock: they force errors and delays, fix the business date and need no database.

**Decision**
- `packages/mock-api` stays and serves frontend tests only.
- The running app uses the real API. Only the Vite `mock` mode, which the browser and visual tests build, sets `VITE_API_MODE=mock`.
- A production build holds no mock code and no service worker file, and a check proves it.
- The mock keeps implementing the shared contracts. A contract change updates the API and the mock together.
- The switch happens in the last backend phase. Until then the app runs on the mock.

**Alternatives**
- **Remove the mock and test the web app against the real API:** one behaviour to maintain, but slower tests, a database for every frontend test and rewritten error and delay cases.
- **Keep the mock as a second way to run the app:** two run modes to document and support.

**Consequences**
- API behaviour is implemented twice. The contracts and `packages/domain` keep the shared part in one place; the API tests, not the mock, verify the backend.
- A criterion verified only against the mock stays labelled as simulated.
