---
description: "Task list for Phase 3 mock system"
---

# Tasks: Phase 3 Mock System

**Input**: Design documents in `specs/003-mock-system/`: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: included. Business rules and isolation are written **before** the code (FR-026, CLAUDE.md). A test task is done when its tests exist and fail for the expected reason.

## Conventions for every task

- Run commands with the Node version in `.nvmrc` (`nvm use`); the default shell has Node 18.
- Paths are relative to the repository root. `DOM` is `packages/domain`, `CON` is `packages/contracts/src`, `MOCK` is `packages/mock-api`.
- "data-model.md" means [`docs/domain/data-model.md`](../../docs/domain/data-model.md); "mock data-model" means [data-model.md](data-model.md) in this folder.
- Rules (`BR`, `AR`, `MR`) and criteria (`AC`) are in [`docs/domain/`](../../docs/domain/). Read the cited ones before writing code. For a missing rule, stop and add it to `docs/domain/open-questions.md`; do not invent it.
- A test name starts with a criterion ID only if it is one of the 15 this phase claims (FR-027). Contract tests for AC-09, 14, 17, 22–25, 28, 30, 32 and 34 are titled `AC-nn: (simulated) …`. Name every other rule test by its rule ID, never by a pending AC ID (FR-028).
- In the same change that adds a claimed test and makes it pass, remove its ID from `quality/ac-pending.json`.
- No code outside `config/app.config.json` holds a threshold or action list. No change in `apps/web/src/`.
- Never disable, skip or weaken a check to make it pass.
- A violation case in `quality/violations/cases.js` follows its row in [contracts/checks.md](contracts/checks.md).
- **[P]**: can run in parallel with other [P] tasks in the same phase (different files, no unfinished dependency).

## Phase 1: Setup

- [X] T001 Add `@inventory/domain: workspace:*` to `packages/mock-api/package.json`; add `test` to the `include` of `packages/domain/tsconfig.json`; run `pnpm install` and confirm `pnpm check` passes
- [X] T002 [P] In `quality/violations/cases.js`, retarget case C-18 from `AC-03` to `AC-04`, both the repeated ID it appends and the expected "repeated ID" message (research R9)

---

## Phase 2: Foundational (blocks all stories)

- [X] T003 Create `config/app.config.json` per [contracts/config.md](contracts/config.md), with the seven actions of `docs/domain/actions.md` and the status mapping of BR-01 (data-model.md `Configuration.aging_threshold_days`, `Configuration.actions`, `Configuration.source_status_mapping`, `Configuration.source_date_formats`, `Configuration.currency`, `Configuration.display_format`)
- [X] T004 Create `CON/config.ts`: the strict `policyConfigSchema` of contracts/config.md (same six `Configuration` fields of data-model.md) and the `Config` response schema of [contracts/api.md](contracts/api.md) "Shapes"; no defaults; export from `CON/index.ts`
- [X] T005 [P] Create `DOM/src/shared/policy.ts` with the `Policy` type, structurally matching the parsed configuration (same keys), and export it from `DOM/src/shared/index.ts`; `domain` imports no other package
- [X] T006 Create `CON/routes.ts`: a route registry keyed by route ID, each with method, path, `session`, `csrf`, request schemas, response schema and error codes (research R4, contracts/api.md "Routes"). Register only `health` now; each story registers its routes together with their handlers and isolation cases. Export from `CON/index.ts`
- [X] T007 [P] Create `MOCK/src/storage.ts` (interface over get, set, remove and key listing; memory and `localStorage` implementations; prefix and keys per mock data-model "Storage keys"; version check, unreadable record and refused write per research R3: never discard, raise an `INTERNAL` error that asks for a reset, and log it with `console.error`) and `MOCK/src/clock.ts` (injected `now()` and `elapsed()`; app defaults per research R2)
- [X] T008 [P] Create `MOCK/src/errors.ts`: build the shared error envelope with a new `requestId` and the status table of contracts/api.md "Errors"; no internal detail in messages
- [X] T009 [P] Create `MOCK/src/config.ts`: import `config/app.config.json`, parse it with `policyConfigSchema` through an exported `loadPolicy(input)`, and throw one line per problem as `C-38: config/app.config.json <key>: <problem>`
- [X] T010 Create `MOCK/src/createMock.ts`: a factory that takes storage, clocks, policy and seed (declare the seed input type: stores with their codes, users, sync runs without counts, raw rows per store, seeded action events; empty until T031), so that tests can pass their own. It builds one handler for each registry route that has a resolver, using the route's method and path, wraps it so a thrown error becomes `INTERNAL`, and skips a route without a resolver instead of throwing, so that C-34 can report it. It also adds the `otherHandlers` list. Rewrite `MOCK/src/handlers.ts` to export the resolver table keyed by route ID (health now; each story adds its resolvers from `MOCK/src/routes/`) and an empty `otherHandlers` list, where a handler outside the registry would show up in C-34. Rewrite `MOCK/src/node.ts` and `browser.ts` to use one instance; `node.ts` also exports `mock` with `reset`, `setNow`, `advance`, `setConfig` and `activityEvents` ([contracts/mock-package.md](contracts/mock-package.md)) on memory storage
- [X] T011 Write `MOCK/test/storage.test.ts` and `clock.test.ts` (prefix, refused write leaves nothing, version mismatch and unreadable record ask for a reset, both clocks move independently), then run `pnpm check`: it passes, including the unchanged health tests

**Checkpoint**: the mock runs from the registry; behaviour is unchanged.

---

## Phase 3: User Story 1 - Each business rule has one tested definition (P1) 🎯 MVP

**Goal**: pure rules in `domain`, driven by the policy.

**Independent Test**: `pnpm exec vitest run packages/domain packages/mock-api/test/config.test.ts` passes with no app or mock server; a test policy with threshold 60 changes aging.

### Tests first

- [X] T012 [P] [US1] Write `DOM/test/date.test.ts`: `AC-03` (two stores, one instant, different local dates and day counts); BR-05 for a source timestamp and a date-only value; a daylight saving change; a store date that differs from the UTC date
- [X] T013 [P] [US1] Write `DOM/test/classify.test.ts`: `AC-07`, `AC-15`; BR-01–03 for all seven statuses, unknown and empty; each BR-23 code with its trigger and non-trigger, including that an empty inventory type or model year raises nothing (research R10); VIN flag precedence and store-only duplicates, flagging every duplicate (BR-13, BR-14); quoting, wrong column count (`UNPARSEABLE_ROW`) and `STORE_MISMATCH`; raw line kept; impossible date, datetime without offset and a date after the run date are invalid (BR-27, research R6, R7)
- [X] T014 [P] [US1] Write `DOM/test/aging.test.ts`: `AC-05` (threshold 90 to 60 by policy only, including the KPI count); BR-04, BR-06, BR-08 for days 0, 90 and 91, non-`in_stock` statuses and a missing date
- [X] T015 [P] [US1] Write `DOM/test/list.test.ts` and `DOM/test/kpis.test.ts`: listed statuses (BR-28); order aging first, days descending, no-days last, ties by ID (BR-29); filters by make, model and day range combined, excluding records without days (BR-31); BR-33–36 and BR-38 with the data of acceptance test 19, empty set, zero denominator, all aging vehicles without a price, and cent-accurate sums
- [X] T016 [P] [US1] Write `DOM/test/actions.test.ts`: AR-04 and AR-05 (current stay by store date, previous stay, no entry date, identical timestamps ordered by ID, history newest first); AR-01, AR-02, AR-08 for unknown, inactive and active codes and a non-aging vehicle
- [X] T017 [P] [US1] Write `MOCK/test/config.test.ts`: `C-38:` the real file parses; a missing key, a wrong type, a negative threshold, duplicate action codes and an unknown key each fail naming the key

### Rules

- [X] T018 [US1] Implement `DOM/src/shared/date.ts` (`toStoreDate(instant, timeZone)`, `storeToday(timeZone, now)`, `daysBetween`, `addDays`) per research R5 (data-model.md `store.timezone`); export it
- [X] T019 [US1] Implement `DOM/src/inventory/row.ts` (CSV line to the named columns of mock data-model "Raw rows") and `classify.ts` (rows of one run to vehicles and import exceptions, with IDs from an injected function): data-model.md `vehicle.id`, `vehicle.store_id`, `vehicle.vin`, `vehicle.vin_flag`, `vehicle.stock_number`, `vehicle.make`, `vehicle.model`, `vehicle.model_year`, `vehicle.inventory_type`, `vehicle.source_status`, `vehicle.status`, `vehicle.in_stock_since`, `vehicle.list_price`, `vehicle.raw_row`, `vehicle.dq_codes`, `import_exception.raw_row`, `import_exception.reason`; value rules of research R7 and R10
- [X] T020 [US1] Implement `DOM/src/inventory/aging.ts` (days, aging flag, aging start date from vehicle, store date and threshold), `list.ts` (listed, filter, order) and `kpis.ts` (aggregate, then `deriveKpis`; field names of contracts/api.md `Kpis`); export from `DOM/src/inventory/index.ts`
- [X] T021 [US1] Implement `DOM/src/actions/current.ts` (`currentAction`, `isPreviousStay`, history order) and `canLog.ts` (code check against the policy; aging flag passed in, no import from `inventory`): data-model.md `action_event.action_code`, `action_event.created_at`; export from `DOM/src/actions/index.ts`
- [X] T022 [US1] Remove AC-03, 05, 07 and 15 from `quality/ac-pending.json`; run `pnpm check`

**Checkpoint**: every rule has one definition and a test.

---

## Phase 4: User Story 2 - A signed-in manager reads only their own store (P2)

**Goal**: sign-in, configuration, list, filter values and data quality, scoped to the session's store.

**Independent Test**: `pnpm exec vitest run packages/mock-api` signs in as each manager and reads every registered route; without a session or across stores nothing is returned.

### Tests first

- [ ] T023 [US2] Write `MOCK/test/helpers.ts` (start the server, sign in as a manager, call a route and parse the response with its registry schema, snapshot storage), `MOCK/test/isolationCases.ts` (the case type and an empty list; not a test file) and `MOCK/test/routeTable.test.ts`: `C-33:` every registry route with `session` has a case in that list, answers 401 without a session and leaves storage unchanged; `C-34:` handlers from `server.listHandlers()` and registry match by method and path; `C-35:` only GET and POST, and every POST is `login`, `logout` or `logAction`. Findings name the route ID or method and path
- [ ] T024 [P] [US2] Write `MOCK/test/auth.test.ts`: sign-in, `me`, sign-out; same `INVALID_CREDENTIALS` for unknown user and wrong password; sixth attempt within 15 minutes is `RATE_LIMITED`, per identifier, released by `mock.advance`; session expires after 8 idle hours and is extended by requests; missing or wrong `x-csrf-token` is `CSRF` with nothing written; order session, token, input (contracts/api.md "Request rules")
- [ ] T025 [US2] Fill `MOCK/test/isolationCases.ts` with one case per protected route and write `MOCK/test/isolation.test.ts`, which runs each case for both managers, asserting own-store data only (names start with `BR-40:`), that no request input selects a store, and that the other store's records are unchanged; plus `AC-17: (simulated)` for the VIN present in both stores
- [ ] T026 [P] [US2] Write `MOCK/test/inventory.test.ts`: `/config` returns only active actions; pages of 50 with a stable order, filtered total and KPIs over the whole filtered set; each filter alone and combined; page past the end; invalid filters and unknown parameters such as `sort` or `storeId` are `VALIDATION`; facets; `lastSyncedAt` and `synthetic`; `AR-11:` each row has its current action or `null`, including a retired code's label through `mock.setConfig`; `AC-32: (simulated)` `login` and `dashboard_view` activity with user, store and time
- [ ] T027 [P] [US2] Write `MOCK/test/dataQuality.test.ts`: every vehicle with a code, sold ones included, and import exceptions with raw rows (BR-25); `AC-14: (simulated)` passing the mock factory a seed of 10 rows, with one unparseable and one wrong-store row: 8 vehicles, 2 exceptions, reconciling sync counts, synthetic mark
- [ ] T028 [P] [US2] Write `MOCK/test/seed.test.ts` asserting every case of spec FR-021 against the seed, including one row for each BR-23 code, and that `sync_run` counts reconcile for both stores

### Seed

- [ ] T029 [US2] Create `MOCK/src/seed/stores.ts`: seed version, `synthetic: true`, the two stores with their codes, managers, and sync runs without counts, of mock data-model "Seed" and "Mock-only fields" (data-model.md `store.id`, `store.name`, `store.timezone`, `user.id`, `user.store_id`, `user.login_identifier`, `user.credential`, `user.display_name`, `user.created_at`, `sync_run.id`, `sync_run.store_id`, `sync_run.finished_at`; mock data-model `Store.code`, `User.passwordDigest`, `Seed.version`, `Seed.synthetic`). IDs are fixed, valid UUIDs
- [ ] T030 [US2] Create `MOCK/src/seed/rows.ts`: invented CSV rows per store covering FR-021 with a comment per case, dates relative to store date 2026-11-27; generate filler rows deterministically so store A lists more than 50 vehicles; fewer than 200 rows in total
- [ ] T031 [US2] Create `MOCK/src/seed/actions.ts`: seeded history including a previous stay, events on a vehicle that is no longer aging and on a sold one, and current actions on some listed vehicles (data-model.md `action_event.id`, `action_event.store_id`, `action_event.vehicle_id`, `action_event.user_id`, `action_event.action_code`, `action_event.note`, `action_event.created_at`, `action_event.in_stock_since_at_event`, `action_event.days_in_stock_at_event`, `action_event.threshold_at_event`); and `MOCK/src/seed/load.ts`, which takes the seed input, derives vehicles and import exceptions with `classify` and calculates each sync run's counts from the result (data-model.md `import_exception.id`, `import_exception.store_id`, `import_exception.sync_run_id`, `sync_run.rows_received`, `sync_run.rows_stored`, `sync_run.rows_excepted`); wire `seed/` into the app and test entries

### Routes

- [ ] T032 [US2] Create `CON/auth.ts` and register `login`, `logout` and `me` in `CON/routes.ts` per contracts/api.md; request schemas are strict
- [ ] T033 [US2] Create `MOCK/src/session.ts` and `MOCK/src/routes/auth.ts`: SHA-256 password check, session and current-session storage, idle expiry, sliding-window attempt limit, anti-forgery token, and a shared guard that runs session then token and gives routes the store and user (research R1, R2; mock data-model `Session.id`, `Session.userId`, `Session.storeId`, `Session.csrfToken`, `Session.lastSeenAt`, `Sign-in attempts`). Record the `login` activity event in `MOCK/src/activity.ts` with `createdAt` per research R2 (data-model.md `activity_event.id`, `activity_event.store_id`, `activity_event.user_id`, `activity_event.type`, `activity_event.created_at`)
- [ ] T034 [US2] Create `CON/inventory.ts` and `CON/dataQuality.ts` with the shapes of contracts/api.md (`CurrentAction`, `Vehicle`, `Kpis`, `InventoryPage`, `DataQuality`; nullability follows data-model.md `vehicle.*` and `import_exception.*`), and register `config`, `inventory`, `facets` and `dataQuality`
- [ ] T035 [US2] Create `MOCK/src/data.ts` (store-scoped reads only: every function takes the session's store ID; vehicles, exceptions, and seeded plus stored action events) and `MOCK/src/routes/config.ts`, `inventory.ts` (compose aging, filters, order, KPIs, page and current action per AR-11; record `dashboard_view`) and `dataQuality.ts`
- [ ] T036 [US2] Remove AC-14, 17 and 32 from `quality/ac-pending.json`; run `pnpm check`

**Checkpoint**: reads are complete and isolated.

---

## Phase 5: User Story 3 - Actions are logged once and never changed (P3)

**Goal**: vehicle detail and the one write.

**Independent Test**: `pnpm exec vitest run packages/mock-api` logs accepted and rejected actions and compares history and vehicle records before and after.

### Tests first

- [ ] T037 [US3] Add the `vehicle` and `logAction` cases to `MOCK/test/isolationCases.ts`; in `isolation.test.ts` write `AC-23: (simulated)` for both managers over list, filters, KPIs, data quality, history and direct read and write by the other store's ID, equal to an unknown ID apart from `requestId`, nothing written; `AC-09: (simulated)` shared VIN, no shared history
- [ ] T038 [US3] Add to `MOCK/test/auth.test.ts`: `AC-22: (simulated)` every protected route, including `logAction`, with no session, an expired session and after sign-out returns no data and writes nothing
- [ ] T039 [P] [US3] Write `MOCK/test/vehicle.test.ts`: detail of listed, sold and never-aging vehicles; history newest first with user name, label and `previousStay`; `canLogAction`; retired code label
- [ ] T040 [P] [US3] Write `MOCK/test/actions.test.ts`: `AC-24: (simulated)`, `AC-25: (simulated)`, `AC-28: (simulated)` (compare every vehicle and other event before and after; current action updated in detail and list), `AC-30: (simulated)` (PUT, PATCH and DELETE are not handled and events are unchanged), `AC-34: (simulated)` with a later threshold change; AR-03 same code twice; AR-10 missing, invalid and duplicate VIN; note blank, 1,000 and 1,001 characters; non-JSON body and extra fields rejected; check order of contracts/api.md; refused storage write returns `INTERNAL` and logs nothing; two instances on one storage keep both events, with new events after all earlier ones

### Routes

- [ ] T041 [US3] Create `CON/vehicle.ts` (`ActionEvent`, `VehicleDetail`, strict action request; data-model.md `action_event.action_code`, `action_event.note`, `action_event.created_at`; narrowing: note at most 1,000 characters) and register `vehicle` and `logAction`; extend `routeTable.test.ts` to require exactly the ten routes of contracts/api.md
- [ ] T042 [US3] Create `MOCK/src/actionLog.ts` (append and list only; one key per event; `createdAt` per research R2; data-model.md `action_event` constraints) and `MOCK/src/routes/vehicle.ts`: detail and logging per spec FR-017 and FR-018, setting user, store, time and the three snapshot fields itself; blank note to `null`
- [ ] T043 [US3] Remove AC-09, 22, 23, 24, 25, 28, 30 and 34 from `quality/ac-pending.json`; run `pnpm check`: 15 covered, 17 pending, 4 deferred

**Checkpoint**: all routes and error codes exist.

---

## Phase 6: User Story 4 - The demo is repeatable and its states can be forced (P4)

**Goal**: demo controls, persistence across reloads and developer documentation.

**Independent Test**: in the production build, log an action, reload, force a delay and an error, then reset.

- [ ] T044 [P] [US4] Write `MOCK/test/controls.test.ts`: delay and failure for one route and all, each error code with its status, applied before other checks and writing nothing; settings survive a new instance on the same storage; `clear`; `reset` removes only prefixed keys and restores seeded history; the same requests give identical results, apart from generated request, session and token values, with the system date set to three different days (SC-005). Also write `MOCK/test/errorCodes.test.ts`: one request per error code, produced without demo controls (`INTERNAL` through a refused storage write), asserting that the codes covered equal the contract's error code list (SC-001)
- [ ] T045 [US4] Create `MOCK/src/controls.ts` and apply it in `createMock.ts`; expose it as `mock.delay`, `fail`, `clear` in `node.ts` and as `window.inventoryMock`, defined inside `startWorker` in `browser.ts` (with `reset` reloading the page), using `localStorage` there (mock data-model "Storage keys" `controls`)
- [ ] T046 [US4] Call `mock.reset()` after each test in `apps/web/test/setup.ts`, importing it only from `@inventory/mock-api/node`
- [ ] T047 [US4] Write `apps/web/e2e/mock-controls.spec.ts` on the production build, using only `page.evaluate`: sign in, log an action, reload and read it back; forced `INTERNAL` shows the existing error view; forced delay shows loading; `clear` restores; `reset` removes the action; no request leaves the origin
- [ ] T048 [P] [US4] Write `packages/mock-api/README.md`: it simulates the backend with no security or data integrity guarantee; synthetic accounts and password; demo controls with console examples; what reset removes; point to it from `CLAUDE.md`
- [ ] T049 [US4] Run `pnpm check`, `pnpm test:e2e` and `pnpm test:visual` (Docker; ask the owner to start it): all pass and no approved image changes

**Checkpoint**: the demo works.

---

## Phase 7: User Story 5 - Breaking a mock-system guarantee is rejected (P5)

**Goal**: checks C-33 to C-38 with repeatable violations.

**Independent Test**: `pnpm check:violations` rejects every case and leaves `git status` unchanged.

- [ ] T050 [P] [US5] Add to `scripts/checks/ac-coverage.js` an exported `SIMULATED` list (contracts/checks.md) and a finding `C-36: <ID> in <file>: …` for a test title of a listed ID without `(simulated)`, covering `it.each` titles; test it in `scripts/tests/ac-coverage.test.js`
- [ ] T051 [P] [US5] Add the `C-37-domain-pure` rule to `.dependency-cruiser.cjs` (from `packages/domain/src/`, anything outside `packages/domain/`) and, in `eslint.config.js`, rules for `packages/domain/src/**` per research R8 whose messages start `C-37:`, keeping the existing rules for those files
- [ ] T052 [US5] Add cases C-33 to C-38 to `quality/violations/cases.js` per contracts/checks.md (two cases for C-37, one per command) and require C-33 to C-38 in `scripts/violations.js`
- [ ] T053 [US5] Run `pnpm check:violations` (Docker): every case rejected, including all earlier ones, and `git status` unchanged

**Checkpoint**: the guarantees are enforced.

---

## Phase 8: Polish and cross-cutting

- [ ] T054 [P] Update `docs/system-design.md`: remove the sort option from §3.5, the API table and §6 (FR-031); §1.1 note that the mock holds sessions; confirm §4 matches contracts/api.md
- [ ] T055 [P] Update `docs/adr/0009-mock-api.md` (session held by the mock, two clocks; research R1, R2) and `docs/frontend-plan.md` §5 (clocks, demo controls)
- [ ] T056 [P] Add `/config/` to `.github/CODEOWNERS`
- [ ] T057 Check the diff against SC-008 and the review-only items of spec "Check Inventory": no change in `apps/web/src/`, no screen, backend or [LATER] item, no threshold or action literal in logic, seed clearly synthetic, and `window.inventoryMock` defined only by `startWorker`, which runs only when `VITE_API_MODE=mock` (FR-024)
- [ ] T058 Run [quickstart.md](quickstart.md) 1–9 and record the results, with test counts and any deviation, in `specs/003-mock-system/evidence.md`
- [ ] T059 After the owner confirms, push and open the pull request with the template; confirm CI passes within 10 minutes (SC-007) and record it in `evidence.md`. If it is over, report to the owner; do not only raise `timeout-minutes`

---

## Dependencies and execution order

```text
Setup (T001–T002) → Foundational (T003–T011) → US1 → US2 → US3 → US4 → US5 → Polish
```

- US1 is independent. US2 needs the rules of US1; US3 needs sign-in and reads from US2.
- US4 needs every route. US5 needs the tests of US2 and US3; T050 and T051 could start after US1.
- AC-09, 22 and 23 are claimed in US3, because each needs vehicle detail or the write.

## Parallel opportunities

| Phase | Can run together |
|---|---|
| Foundational | T007–T009 |
| US1 | T012–T017 |
| US2 | T023 first (shared helpers), then T024 and T026–T028 |
| US3 | T039 and T040 |
| US4 | T044 and T048 |
| US5 | T050 and T051 |
| Polish | T054–T056 |

Example for US1: write `date.test.ts`, `classify.test.ts`, `aging.test.ts`, `list.test.ts`, `kpis.test.ts` and `actions.test.ts` together, then implement T018–T021 in order.

## Implementation strategy

1. Setup and Foundational.
2. **MVP**: US1. Stop and review the rules; nothing later can be trusted until they are right.
3. US2, then US3. Review isolation before continuing.
4. US4, US5, then Polish and the pull request.

Commit after each phase when the owner asks. `pnpm check` must pass at the end of every phase.
