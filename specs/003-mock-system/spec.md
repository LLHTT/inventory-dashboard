# Feature Specification: Phase 3 Mock System

**Feature Branch**: `phase-3-mock-system`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Phase 3 (mock system) from docs/frontend-plan.md §8. Add the shared contracts for every route in docs/system-design.md §4, the business rules in packages/domain (store date, aging, KPIs, row classification, current action), the policy config in config/app.config.json, and the mock in packages/mock-api: handlers for all routes and error codes, sessions, CSRF, rate limit, store isolation with cross-store 404, filtering, sorting, pagination, activity events, an append-only action log in browser storage, synthetic raw seed data for two stores with seeded action history, an injected clock with a fixed seed date, and demo controls for latency, errors and data reset (plan §5, ADR-0009). Business rules and store isolation are test-first. Remove from quality/ac-pending.json AC-03, 05, 07 and 15 (domain unit tests) and AC-09, 14, 17, 22, 23, 24, 25, 28, 30, 32 and 34 (contract tests, labelled as simulated). Other criteria stay pending until the phase that verifies them in the UI. The placeholder screen keeps working. Done when unit and contract tests pass, every protected route is in the isolation tests, and a deliberate violation of each new automated check fails. Out of scope: sign-in, dashboard, vehicle and any other screen, web feature code, the real backend, database, seed loader and reset CLI (AC-10, 11, 12 and 33 stay deferred), and [LATER] items."

The users of this feature are the people and agents who build the product, and in later phases anyone who tries the demo. Package layout and tool choices are fixed by [`docs/frontend-plan.md`](../../docs/frontend-plan.md) §5 and [ADR-0009](../../docs/adr/0009-mock-api.md); routes and error codes by [`docs/system-design.md`](../../docs/system-design.md) §4–5. Business rules (`BR-nn`, `AR-nn`, `MR-nn`) and acceptance criteria (`AC-nn`) are defined in [`docs/domain/`](../../docs/domain/). None of these are restated here.

The mock demonstrates behaviour for the frontend only. It gives no security or data integrity guarantee, and every criterion verified against it is **simulated**.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Each business rule has one tested definition (Priority: P1)

A contributor relies on one set of rules for store dates, aging, KPIs, row classification and current action, driven by one policy configuration. A future backend can reuse the same rules.

**Why this priority**: Every route, and so every later screen, shows results of these rules. Nothing else can be trusted until they are right.

**Independent Test**: Run the rule tests alone, with no app, browser or mock, then change the threshold in a test configuration and see the results change.

**Acceptance Scenarios**:

1. **Given** two stores whose local dates differ at the same instant, **When** days in stock is computed for the same entry date, **Then** each uses its own store date (AC-03).
2. **Given** a vehicle at 75 days, **When** the configured threshold changes from 90 to 60 with no code change, **Then** it is aging and counted in the aging KPIs (AC-05).
3. **Given** a raw row with an unrecognised source status, **When** it is classified, **Then** it has no status, is not aging and carries `UNKNOWN_STATUS` (AC-07).
4. **Given** a raw row with a date in no configured format and a price of 0, **When** it is classified, **Then** both values are empty, the raw values are kept and both exception codes are raised (AC-15).
5. **Given** a configuration that is missing a key or has an invalid value, **When** the system starts, **Then** it stops with a message naming the problem and uses no default.

---

### User Story 2 - A signed-in manager reads only their own store (Priority: P2)

Code written for the screens signs in as a seeded manager and reads the configuration, inventory list, KPIs, filter values and data-quality list of that manager's store, in the shapes the shared contracts define.

**Why this priority**: This is what Phase 4 is built on. Isolation is built with the first protected route, not added later.

**Independent Test**: Run the contract tests: sign in as each manager, read every route this story adds, and try each one without a session; neither manager receives the other store's data. Scenarios 2 to 4 also need vehicle detail and logging, so AC-09, 22 and 23 are completed with User Story 3.

**Acceptance Scenarios**:

1. **Given** seed rows that include one unparseable row and one naming another store, **When** they are loaded, **Then** every other row is a vehicle, both bad rows are import exceptions in the data-quality list, the load counts reconcile and the data is marked synthetic (AC-14, simulated).
2. **Given** no session, an expired session or a signed-out session, **When** any protected route is called, **Then** it returns the unauthenticated error, no data, and nothing is written (AC-22, simulated).
3. **Given** managers of stores A and B, **When** either reads or writes using the other store's record identifiers, **Then** the result is the same not-found as for an identifier that does not exist, and nothing is written (AC-23, simulated).
4. **Given** one VIN in both stores, **When** each manager reads their data, **Then** neither record is flagged duplicate, nothing reveals the other record, and no history is shared (AC-09, AC-17, simulated).
5. **Given** a store with more listed vehicles than one page, **When** the list is read with filters and a page number, **Then** it returns that page in the default order, each vehicle's current action or none, the filtered total, and KPIs over the whole filtered set (AR-11, BR-29, BR-31, BR-32).
6. **Given** a manager who signs in and reads the inventory list, **When** recorded activity is inspected, **Then** a `login` and a `dashboard_view` event exist with user, store and time (AC-32, simulated).
7. **Given** wrong credentials or an unknown user, **When** sign-in is attempted, **Then** both get the same error; after the permitted attempts are used up, further attempts are rate limited.

---

### User Story 3 - Actions are logged once and never changed (Priority: P3)

A signed-in manager reads a vehicle's detail, logs an action on an aging vehicle through the mock and sees it in that vehicle's history, which only ever grows. This story completes AC-09, 22 and 23.

**Why this priority**: It is the only change a manager can make in the product, and Phase 5 depends on it. It needs sign-in, isolation and the vehicle detail first.

**Independent Test**: Run the contract tests: log accepted and rejected actions, then compare the history and vehicle records before and after.

**Acceptance Scenarios**:

1. **Given** a code that is not an active configured code, or only a note, **When** it is submitted, **Then** it is rejected and no event is created (AC-24, simulated).
2. **Given** a non-aging, an in-transit and a sold vehicle, **When** an action is submitted for each, **Then** each is rejected (AC-25, simulated).
3. **Given** an aging vehicle, **When** an action is logged with only its code, **Then** one event is added, current action is updated in the vehicle detail and the list, and no vehicle field or other record changes (AC-28, simulated).
4. **Given** an existing event, **When** an update or delete is attempted through any route, **Then** no route accepts it and the event is unchanged (AC-30, simulated).
5. **Given** a logged `NO_ACTION`, **When** the threshold later changes, **Then** the event keeps the entry date, days in stock and threshold from write time (AC-34, simulated).
6. **Given** a request without a valid anti-forgery token, **When** it tries to write, **Then** it is rejected and nothing is written.

---

### User Story 4 - The demo is repeatable and its states can be forced (Priority: P4)

Someone running the app gets the same synthetic data every time, keeps their logged actions across reloads, and can force slow or failing responses or restore the original data. The placeholder screen works as before.

**Why this priority**: It supports building and showing loading and error states in Phases 4 and 5, but nothing else depends on it.

**Independent Test**: In the production build, log an action, reload, force latency and an error, then reset, using only the mock's demo controls.

**Acceptance Scenarios**:

1. **Given** a fresh browser, **When** the app starts, **Then** it holds the seeded data for both stores, and the same requests give the same results on any calendar day.
2. **Given** a logged action and a signed-in session, **When** the page is reloaded, **Then** both are still there.
3. **Given** a forced delay or error, **When** a route is called, **Then** the response is delayed or fails with a contract-shaped error until the control is turned off.
4. **Given** logged actions, **When** the data is reset, **Then** all synthetic data returns to its seeded state; no control edits or deletes a single event.
5. **Given** the production build, **When** the placeholder screen loads, **Then** it shows the same loading, status and error behaviour as before.

---

### User Story 5 - Breaking a mock-system guarantee is rejected (Priority: P5)

A contributor or agent adds a route without isolation tests, drifts from a contract, or puts I/O into the rules. A check fails and names the problem.

**Why this priority**: It keeps the guarantees as later phases add code. It needs the routes and rules to exist.

**Independent Test**: Introduce one deliberate violation per row of the Check Inventory and confirm that the named check fails for that reason.

**Acceptance Scenarios**:

1. **Given** a passing repository, **When** any one violation from the Check Inventory is introduced, **Then** the owning command fails and names the rule and the route, file, test or key.
2. **Given** the deliberate violations, **When** CI runs, **Then** it verifies that every one is rejected and leaves the code unchanged.

### Edge Cases

- A store has no listed vehicle matching the filters: counts are zero, and average and percentage have no value (BR-36).
- Aging vehicles without a price: excluded from the value total and counted separately (BR-34). A vehicle value that is missing is returned as empty, never zero or a default.
- Day 90 and day 91 at threshold 90; the day of entry (day 0); a date after the store's current date (invalid).
- A store-local date that differs from the UTC date, including around a daylight saving change.
- Several events with the same timestamp: history and current action still have one stable order.
- An event dated before the current entry date stays in history as "previous stay" and is never the current action. A vehicle with no entry date has no current action.
- A past event with a code that is no longer active keeps its label, also when it is the current action in the list; the code cannot be logged (AR-08).
- An unrecognised inventory type or unreadable model year is left empty and listed as an exception; the vehicle still ages if it qualifies. An empty one raises nothing (BR-23).
- Filter input that is negative, not a whole number, or has a minimum above the maximum: rejected as a validation error. A page beyond the last returns no rows and the correct total.
- A write that is not well-formed, or a note over the length limit: rejected with nothing written. A blank note is stored as no note.
- A request that breaks several rules at once: authentication is checked first, then the anti-forgery token, then the input, then the record, so an unauthenticated or foreign caller learns nothing.
- Browser storage is full or refuses a write: the action fails with an error and is not shown as logged.
- Stored browser data is unreadable or from another seed version: the mock reports it and asks for a reset. It does not silently discard events.
- Two tabs of one browser log actions: all events are kept.
- A forced error or delay must not leave a partly written event.

## Requirements *(mandatory)*

### Functional Requirements

**Policy configuration**

- **FR-001**: One configuration file MUST hold the aging threshold, the action list (code, label, definition, active flag), the source status mapping, the source date formats, the currency and the display format, with the values of the domain documents.
- **FR-002**: The configuration MUST be validated at startup and MUST fail with a message naming the invalid key. Logic MUST NOT contain a threshold or action list of its own.

**Business rules**

- **FR-003**: The rules MUST cover store date (BR-05), status mapping (BR-01–03), aging (BR-04, BR-06–09), VIN flags (BR-13, BR-14), data-quality classification (BR-23, BR-24, BR-26, BR-27, import exceptions), default order (BR-29), KPIs (BR-33–36, BR-38), current action and previous stay (AR-04, AR-05) and the list's current action (AR-11).
- **FR-004**: The rules MUST be pure: the current time and configuration are given to them, and they read no clock, storage or network. Each rule MUST have one definition.
- **FR-005**: Rules MUST be grouped by owner as in ADR-0009 (shared, inventory, actions).

**Contracts**

- **FR-006**: Shared contracts MUST define the request, response and error shapes of every route in system design §4. A value that can be missing MUST be declared so, and no contract may supply a default for vehicle data.
- **FR-007**: The contracts MUST carry what the planned screens need so that no screen computes a rule: derived days, aging flag and start date, data-quality codes, KPI values with their "no value" cases, current action (code and label, in the list and vehicle detail), history with user name and previous-stay mark, whether an action can be logged, "last synced at" and the synthetic-data mark.
- **FR-008**: The API client MUST keep validating responses against the contracts.

**Mock routes and access**

- **FR-009**: The mock MUST provide every route of system design §4 with its success responses and every listed error code in the shared error format, with a request identifier and no internal detail.
- **FR-010**: Sign-in MUST use the seeded accounts. A session MUST survive a reload, end at sign-out and expire after 8 hours without a request. Unknown user and wrong password MUST be indistinguishable. More than 5 sign-in attempts for one identifier within 15 minutes MUST be rate limited.
- **FR-011**: Every route except sign-in and health MUST require a session. Every write by a signed-in user MUST require that session's anti-forgery token.
- **FR-012**: The mock MUST take the store from the session only. Every read and write MUST be limited to it, and another store's record MUST be answered exactly like a missing one.

**Inventory and data quality**

- **FR-013**: The list MUST show listed vehicles (BR-28) in the BR-29 order with a stable tie-break, filtered by make, model and minimum and maximum days (BR-31), in pages of 50, with the filtered total and KPIs over the whole filtered set. Each row MUST carry the vehicle's current action, or none (AR-11). No other sort order is offered, and the current action is not a filter.
- **FR-014**: Filter values MUST be the makes and models of the store's listed vehicles.
- **FR-015**: The data-quality route MUST return every vehicle of the store that has an exception code, including sold ones, and every import exception of the store (BR-25).
- **FR-016**: Each successful sign-in and inventory list read MUST record its activity event (MR-01).

**Vehicle detail and actions**

- **FR-017**: Vehicle detail MUST return any vehicle of the store, including a sold one, with derived aging, current action, full history (AR-05) and whether an action can be logged.
- **FR-018**: Logging MUST accept only an active configured code on a vehicle that is aging at write time (AR-01, AR-02, AR-08), reference the vehicle ID (AR-10), set user, store and time itself, record the MR-03 snapshot, allow an optional note, change nothing else (AR-06, AR-09) and return the new event and current action.
- **FR-019**: Action and activity events MUST be insert-only, persisted in browser storage, with no route or control that updates or deletes one.

**Seed data and time**

- **FR-020**: The mock MUST hold synthetic raw rows for two stores in different time zones, one manager account each, and one load record per store, and MUST derive vehicles and import exceptions from the raw rows using the rules, keeping each raw row (BR-24).
- **FR-021**: The seed data MUST include at least: every source status and an unrecognised one; days 0, 90 and 91; every exception code; both import exception reasons; one VIN in both stores and a duplicate VIN within a store; vehicles of several makes, models and days in stock, enough to tell each filter and their combination apart; aging vehicles with and without prices; seeded history including a previous stay and events on a vehicle that is no longer aging and on a sold one; and more than one page of listed vehicles in one store.
- **FR-022**: Time MUST come from a replaceable clock. In the app, the store dates MUST follow from a fixed seed date, and new events MUST sort after all earlier ones. Tests MUST be able to set the time.

**Running and demo**

- **FR-023**: The mock MUST run in the browser for the app and in the test environment, behind its two existing entry points only.
- **FR-024**: Demo controls MUST force a delay or a chosen error on routes, turn both off, and reset all synthetic data in browser storage. They MUST belong to the mock, need no app screen, be documented for developers and be absent when the mock is turned off.
- **FR-025**: The placeholder screen and the gallery MUST behave and look as before.

**Verification**

- **FR-026**: Tests for business rules and store isolation MUST be written before the code that makes them pass.
- **FR-027**: AC-03, 05, 07 and 15 MUST be covered by rule tests, and AC-09, 14, 17, 22–25, 28, 30, 32 and 34 by contract tests whose names mark them as simulated. Exactly these 15 MUST be removed from the pending list.
- **FR-028**: AC-01, 02, 04, 06, 08, 13, 16, 18–21, 26, 27, 29, 31, 35 and 36 stay pending. Tests here for the rules behind them MUST be named by rule ID, not by those criterion IDs.
- **FR-029**: Isolation tests MUST cover every protected route, both without a session and across stores, and MUST confirm that the other store's data is unchanged.
- **FR-030**: Every check in the Check Inventory MUST be active, fail on its violation and have a repeatable deliberate violation that CI runs. Existing checks MUST keep rejecting their violations and MUST NOT be weakened.
- **FR-031**: The system design, plan, `CLAUDE.md` and ADRs MUST be updated wherever this phase makes them wrong, including the system design's mention of a sort parameter.

### Check Inventory

Numbering continues from Phase 2. Each row needs one deliberate violation. Where a row names several, each must be reported. Failing rule and contract tests and acceptance coverage are already checked (C-17, C-18), as are the import boundaries (C-12, C-13, C-15).

| ID | Check | Deliberate violation |
|---|---|---|
| C-33 | Isolation covers every protected route | A route added to the contracts and mock but not to the isolation tests |
| C-34 | Every contracted route is mocked, and nothing else | A contracted route with no handler, and a handler for an uncontracted route |
| C-35 | Append-only routes | A route that updates or deletes |
| C-36 | Criteria verified against the mock are labelled | A test for a simulated criterion without the label |
| C-37 | Domain purity (constitution X) | A rule that reads the clock, storage or network, or imports the mock or app |
| C-38 | Configuration is valid | A missing key and an invalid value in the configuration file |

**Review only**: that tests were written first; that no threshold or action code is written into logic; and that the seed data is synthetic.

### Key Entities

Fields and constraints follow [`data-model.md`](../../docs/domain/data-model.md).

- **Store**: a dealership location with a time zone; the scope of all data access.
- **User**: a seeded manager of exactly one store.
- **Vehicle**: one record per received row, with its raw row, normalised values and data-quality codes.
- **Import exception**: a received row that cannot become a vehicle, with its reason.
- **Sync run**: one load of a store's rows, with reconciling counts and completion time.
- **Action event**: an unchangeable record of an action on a vehicle, with its write-time snapshot.
- **Activity event**: a record of a sign-in or dashboard view.
- **Session**: a signed-in user's simulated session and anti-forgery token.
- **Policy configuration**: the threshold, actions, status mapping, date formats and display settings.

The baseline snapshot is not built: no route reads it and its criterion (AC-33) is deferred.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the routes in system design §4 and 100% of its error codes are reproduced by at least one contract test.
- **SC-002**: 100% of protected routes are in the isolation tests, with zero cases of another store's data returned or changed.
- **SC-003**: The pending list shrinks from 32 to 17 criteria, and 4 remain deferred.
- **SC-004**: 100% of the cases in FR-021 are present in the seed data and asserted by a test.
- **SC-005**: The same requests return identical results in 3 consecutive runs, including runs at different calendar dates.
- **SC-006**: 100% of the checks C-33 to C-38 and all earlier violations are rejected.
- **SC-007**: All checks pass locally and in CI, and a pull request still gets its full result within 10 minutes.
- **SC-008**: Zero screens, web feature code, backend, database or [LATER] items are added.

## Assumptions

- The route paths, error codes, page size (50), session timeout (8 hours) and sign-in limit (5 per 15 minutes) come from system design §4 and ADR-0002. The mock sees no network address, so the limit is per identifier.
- "Sorting" means the fixed BR-29 order. The table has no sorting controls (Phase 2), so no sort choice is contracted.
- A note is optional and at most 1,000 characters. No domain rule sets a limit.
- Make and model filters take one value each and match exactly.
- Demo controls are operated from the browser's developer tools or the page address; planning picks the mechanism. They add no screen or design-system component.
- Demo account credentials are synthetic, are not secrets and are documented for developers.
- The configuration lists the seven actions of `actions.md`, all active. A retired code (AC-29) is exercised with a test configuration.
- Small fixtures may supplement the seed data in tests, for example the exact 10 rows of AC-14.
- Activity events have no route; tests of the mock inspect them directly.
- The mock is not load tested, and several thousand vehicles (OQ-25) is not a target for it.
- The README statement that the mock gives no guarantee is delivered in Phase 6.

## Constitution Compliance

| Principle | How this spec complies |
|---|---|
| Delivery Scope, IX | Contracts, domain rules and a mock only; no backend or database; the mock is labelled as no guarantee |
| I | Aging derives only from the received `in_stock_since` (FR-003) |
| II | Events are insert-only; the only reset is the whole-data demo control (FR-019, FR-024) |
| III, IV | Missing stays missing; every raw row is kept and every exception listed (FR-006, FR-015, FR-020) |
| V, XI | Session required, store from the session, cross-store not-found, isolation tests (FR-011, FR-012, FR-029) |
| VI | Threshold and actions come from configuration (FR-001, FR-002) |
| VII | 15 criteria claimed, mock ones labelled simulated, deferred ones not faked (FR-027, FR-028) |
| VIII | Only [MVP] items; no sort choice, baseline snapshot or screen |
| X, XIII | One pure definition per rule, split by owner (FR-004, FR-005) |
| XII | No web feature code; the app still reaches the mock only at start-up |
| XIV | No UI change; no check is weakened (FR-025, FR-030) |
