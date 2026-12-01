---
description: "Tasks for Phase 4: sign-in and dashboard"
---

# Tasks: Phase 4 Sign-in and Dashboard

**Input**: Design documents in `specs/004-phase-4-sign-in-dashboard/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui.md, quickstart.md

**Tests**: Requested. UI is tested after it is built. Test names that cover a criterion start with its ID and say "(simulated)"; its ID leaves `quality/ac-pending.json` in the same task. Paths are under `apps/web/` unless they start with another top-level folder.

## Phase 1: Setup

- [X] T001 Add `react-router` 8.5.3 to `apps/web/package.json` and update `pnpm-lock.yaml`
- [X] T002 [P] Add AC-01, 04, 06, 13, 16, 18, 19, 20, 21 and 35 to `SIMULATED` in `scripts/checks/ac-coverage.js`

## Phase 2: Foundational

- [X] T003 Extend `src/shared/api/client.ts` and `index.ts`: GET and POST with optional abort signal and 204, anti-forgery token in memory only, one unauthenticated listener that ignores requests of an earlier session (research R-03, R-04; FR-007)
- [X] T004 [P] Create `src/shared/config/` (useConfig, query key, index) for GET /config
- [X] T005 [P] Create `src/shared/format/` (money, number, percent, date-time) per research R-08, passing `null` through (FR-016)
- [X] T006 [P] Create `src/shared/query/refresh.ts` with the dashboard refresh options and the rule that turns a query into `loading`, `error` or data (research R-06; data-model.md "Region states")

## Phase 3: User Story 1 - Sign in and out (P1)

**Goal**: A guarded app with sign-in, sign-out and a clean end of session.

**Independent Test**: Open `/` signed out, sign in, reload, sign out, go back.

- [X] T007 [US1] Create `src/features/auth/` (index.ts, queryKeys.ts, useMe, useLogin, useLogout, LoginForm) per contracts/ui.md "Sign-in"; useMe sets the token and refreshes per research R-06
- [X] T008 [US1] Create `src/app/session.tsx`: query client per session, end-session on sign-in, sign-out, unauthenticated and BroadcastChannel messages, focus forwarding (research R-02, R-03, R-05, R-06)
- [X] T009 [US1] Create `src/app/nextAddress.ts`, `RequireAuth.tsx`, `LoginRoute.tsx`, `NotFoundPage.tsx`, `routes.tsx` (public and guarded screens, data-model.md "Session") and a first `DashboardPage.tsx` with the header store name and sign-out
- [X] T010 [US1] Rewrite `src/app/App.tsx` and `providers.tsx` for the router; delete `src/features/health/`
- [X] T011 [US1] Move the health tests: error envelope, no envelope, broken contract and network failure into `test/client.test.ts`, with new POST, token and listener cases; delete `test/health.test.tsx`; export the mock controls from `test/setup.ts` and add helpers in `test/helpers.tsx`
- [X] T012 [US1] Write `test/access.test.tsx`: spec US1 scenarios 1–9, the not-found view, the AC-22 cases labelled simulated, and the token absent from storage, cookies and address
- [X] T013 [US1] Write `test/screens.test.tsx` (C-39): every screen outside `/login` and `/design-system` redirects without a session, and manager B never sees store A data after A signs out (FR-026)

## Phase 4: User Story 2 - Aging stock first (P2)

**Goal**: Header and inventory table with pagination.

**Independent Test**: Sign in and compare header and rows with the seed.

- [X] T014 [US2] Create `src/features/inventory/` base: index.ts, queryKeys.ts, useInventorySearch (page; data-model.md "Dashboard view.page"), useInventory
- [X] T015 [US2] Create `src/features/inventory/SyncStatus.tsx` (research R-09; FR-008) and `InventoryTable.tsx` with columns, VIN marks, aging badge, pagination and first-page action (contracts/ui.md "Dashboard")
- [X] T016 [US2] Compose them in `src/app/DashboardPage.tsx`
- [X] T017 [US2] Write `test/inventory.test.tsx` for AC-01, AC-04, AC-06, AC-21, AC-35, header values and pagination edge cases; remove those five IDs from `quality/ac-pending.json`

## Phase 5: User Story 3 - Filters and KPIs (P3)

**Goal**: Filters in the address that drive rows and tiles together.

**Independent Test**: Filter, reload, go back, reset.

- [X] T018 [US3] Extend `src/features/inventory/useInventorySearch.ts` with make, model, minDays and maxDays (data-model.md "Dashboard view.minDays", "Dashboard view.maxDays", "Dashboard view.make", "Dashboard view.model"; research R-07) and add `useFacets.ts`
- [X] T019 [US3] Create `src/features/inventory/FilterBar.tsx` and `KpiBar.tsx`; handle invalid entries in the tiles and table; compose in `src/app/DashboardPage.tsx`
- [X] T020 [US3] Write `test/filters.test.tsx` for AC-18, AC-19, AC-20 and spec US3 scenarios 4–7 with the address edge cases; remove AC-18, 19 and 20 from `quality/ac-pending.json`

## Phase 6: User Story 4 - Data quality (P4)

**Goal**: Every exception visible.

**Independent Test**: Match the panel with the seed rows.

- [X] T021 [US4] Create `src/features/data-quality/` (index.ts, queryKeys.ts, useDataQuality, labels, DqPanel) per FR-015 and contracts/ui.md; compose it below the table in `src/app/DashboardPage.tsx`
- [X] T022 [US4] Write `test/dataQuality.test.tsx` for AC-13, AC-16, import exceptions, a row without stock number and VIN, empty tables and independence from filters; remove AC-13 and 16 from `quality/ac-pending.json`

## Phase 7: User Story 5 - States and freshness (P5)

**Goal**: Every region honest about loading, failure and age.

**Independent Test**: Force delays and errors; wait and refocus.

- [X] T023 [US5] Write `test/states.test.tsx`: loading, error and retry per region, one failure leaving others working, failed refresh replacing data, refresh at 60 seconds and on focus without losing typed entries, none while hidden, and no "live" or "real-time" text; fix any gap found

## Phase 8: Browser checks and finish

- [X] T024 Rewrite `e2e/`: replace `health.spec.ts` with `fonts.spec.ts` (fonts and no other host, on sign-in and dashboard), add `journeys.spec.ts` (J1 steps 1–4 and 8, J3), extend `a11y.spec.ts` and `keyboard.spec.ts` to sign-in and dashboard, rewrite `mock-controls.spec.ts` on the dashboard, with a shared `e2e/support.ts`
- [X] T025 In `e2e/visual/visual.spec.ts` replace the placeholder with the signed-in dashboard; delete the placeholder images and create the dashboard images with `pnpm test:visual:update`; confirm the gallery images are unchanged
- [X] T026 In `quality/violations/cases.js` retarget C-10, C-11 and C-32 and add C-39 to C-42 (contracts/ui.md "Checks"); extend `REQUIRED` in `scripts/violations.js` to 42
- [X] T027 [P] Update `docs/system-design.md` §6, `docs/frontend-plan.md`, `docs/design-system/patterns.md`, `CLAUDE.md` and `packages/mock-api/README.md` where this phase makes them wrong (FR-029)
- [X] T028 Run `quickstart.md`: `pnpm check`, `pnpm test:e2e`, `pnpm test:visual`, `pnpm check:violations`; confirm the CI job stays under its 10-minute limit (SC-006)

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 → US2. US3 needs US2. US4 needs US1 only. US5 needs US2–US4. Phase 8 needs all stories.
- Parallel: T004, T005 and T006 after T003; US4 can be built beside US3; T027 beside T024–T026.

## Implementation Strategy

US1 alone is a guarded app with an empty dashboard. Each later story adds one visible part and keeps `pnpm check` passing. Commit after each phase.

## Phase 9: Convergence

- [X] T029 Test that the dashboard does not scroll sideways at 768px, in `apps/web/e2e/layout.spec.ts`, per spec edge case "A narrow screen" (partial)
