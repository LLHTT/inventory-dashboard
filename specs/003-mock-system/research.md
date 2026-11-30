# Research: Phase 3 Mock System

Date: 2026-11-30. "Verified" means run on this machine (Node 22.23.3).

## R1 Session transport

**Decision**: the mock holds the session itself. Login saves a session record and a "current session" entry in the mock's storage; logout deletes both. The mock reads the current session from storage, not from request cookies. The app is unchanged: it keeps sending `credentials: 'same-origin'`, and a real API will set an `httpOnly` cookie.

**Verified** with MSW 3.0.8: under Node, a mocked `Set-Cookie` is not sent back on the next request. MSW keeps cookies only outside Node (`cookie-store.ts`), so contract tests and the jsdom tests of later phases would lose the session.

**Consequences**: one session per browser, shared by tabs, as with a cookie. Tests switch managers by signing in again. The `Set-Cookie` header is not simulated.

**Alternatives**: mocked cookies, with tests carrying them by hand (two behaviours, and every later UI test would need it); a token header (the app would change for a real API).

## R2 Two clocks

**Decision** (owner input): the mock takes two injected clocks.

| Clock | In the app | Used for |
|---|---|---|
| `now()` | The fixed seed instant `2026-11-27T18:00:00Z` | Store date, days in stock, KPIs, action snapshots, event timestamps |
| `elapsed()` | `Date.now()` | Session idle timeout, sign-in rate-limit window, forced delay |

A new action or activity event gets `createdAt = max(now(), latest stored event + 1 s)`. Events therefore sort after all earlier ones (FR-022). The seed instant is 13:00 in New York and 10:00 in Los Angeles, so tens of thousands of events stay on the seed date.

Tests set both clocks.

**Rationale**: one frozen clock would never expire a session or release a rate-limited user; one real clock would change aging every day. Wall-clock time is used for `elapsed()` because sessions survive a reload.

## R3 Browser storage

**Decision**: one storage key per record, under the prefix `inventory-mock:`. An event is written once with one `setItem` and never rewritten. The storage is an injected interface: `localStorage` in the browser, memory in Node.

**Rationale**: two tabs cannot overwrite each other's events; a failed write leaves nothing partly written; append-only holds by construction.

**Rules**: a refused write returns `INTERNAL` and logs nothing. A version key that differs from the seed version, or an unreadable record, makes data routes return `INTERNAL` with a message asking for a reset, and a console error. Nothing is discarded. Reset removes every key with the prefix.

**Alternatives**: one JSON array (concurrent tabs lose events); IndexedDB (asynchronous code for a few small records).

## R4 Route registry

**Decision**: `packages/contracts` exports one registry of routes: ID, method, path, whether it needs a session and an anti-forgery token, request schemas, response schema and error codes. The mock builds its handlers from a table keyed by route ID. The checks C-33 to C-35 compare the registry, the handlers and the isolation tests.

**Verified**: `server.listHandlers()` exposes each handler's method and path, and an unmocked `DELETE` is rejected under `onUnhandledFrame: 'error'`.

**Alternative**: separate lists in the mock and the tests, which can drift.

## R5 Store dates

**Decision**: `Intl.DateTimeFormat(...).formatToParts` in `domain/shared` converts an instant to a store date; calendar days are the difference of two dates at UTC midnight. No date library.

**Verified**: correct dates across zones and around a daylight saving change.

## R6 Policy configuration

**Decision**: `config/app.config.json`, validated by a strict Zod schema in `packages/contracts`. `packages/domain` declares its own `Policy` type and imports nothing. The mock imports the JSON, parses it when it starts and throws an error naming each bad key, so the app shows its existing "could not start the mock API" message.

**Verified**: TypeScript 6.0 type-checks the JSON import with the current base settings.

**Assumptions** (no domain value exists; OQ-28 allows one configured set): currency `USD`, locale `en-US`. Date formats are named: `iso-date` (`YYYY-MM-DD`) and `iso-datetime` (with an offset). A datetime without an offset is ambiguous and therefore invalid (BR-27).

## R7 Raw rows

**Decision**: each seed row is one line of CSV text, as the future loader will receive it (ADR-0005). `domain/inventory` parses it. A row with the wrong number of columns or broken quoting is `UNPARSEABLE_ROW`; a row whose store code differs from the run's store is `STORE_MISMATCH`. Hand-written rows cover every case in FR-021; generated rows with fixed values fill a store past one page.

**Assumptions**: a value that is empty after trimming is missing; other values are used as received (OQ-08). Statuses match the mapping exactly. A price is a plain decimal with up to two places. Money sums are computed in cents.

## R8 Domain purity (C-37)

**Decision**: `packages/domain` has no dependencies. dependency-cruiser forbids any import from outside the package. ESLint forbids, in `domain/src`: network, storage, timer and console globals, `Date.now`, `new Date()` without an argument, `Math.random` and `crypto`. The type check already has no DOM or Node types.

## R9 Existing checks that this phase touches

- C-18's violation repeats `AC-03` on the pending list. `AC-03` leaves the list now, so the case uses a criterion that stays pending (`AC-04`) and expects the same message.
- `scripts/violations.js` requires cases up to C-32; the range extends to C-38.

## R10 Inventory type and model year exceptions

**Decision** (owner, 2026-11-30): add `UNKNOWN_INVENTORY_TYPE` and `INVALID_MODEL_YEAR` to BR-23, so every unusable value is visible (constitution IV). The value becomes null and the raw row is kept; aging is unaffected. An empty value raises no code. Inventory types match exactly; a model year is readable if it is a four-digit whole number. The seed holds one row for each code.

**Alternative**: narrow constitution IV, which needs an amendment.
