---
description: "Tasks for Phase 5: vehicle and actions"
---

# Tasks: Phase 5 Vehicle and Actions

**Input**: Design documents in `specs/005-phase-5-vehicle-and-actions/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui.md, quickstart.md

**Tests**: Requested. UI is tested after it is built. Test names that cover a criterion start with its ID and say "(simulated)"; its ID leaves `quality/ac-pending.json` in the same task. Contracts, domain and mock behaviour do not change. Paths are under `apps/web/` unless they start with another top-level folder.

## Phase 1: Setup

- [X] T001 Add AC-02, 08, 26, 27, 29, 31 and 36 to `SIMULATED` in `scripts/checks/ac-coverage.js`
- [X] T002 Rewrite the C-18 case in `quality/violations/cases.js` so it needs no entry on the real pending list: pending list `AC-02, AC-11, AC-99, AC-26, AC-26`, an added untested `**AC-98**` in `docs/domain/acceptance-tests.md`, and the same kinds of expected failure

## Phase 2: Foundational

- [X] T003 [P] Create `src/shared/vehicle/` (index.ts with status, VIN mark and inventory type labels) and use it in `src/features/inventory/InventoryTable.tsx` (research R-08; FR-005)
- [X] T004 [P] Add a date-without-time formatter to `src/shared/format/format.ts`, passing `null` through, with a test in `test/format.test.ts` that holds in a time zone behind UTC (research R-08; FR-006)
- [X] T005 [P] Export a configuration refresh from `src/shared/config/` for a retired action (research R-03)
- [X] T006 Add `src/shared/design-system/ui/TextLink.tsx` with its export, `test/ui/TextLink.test.tsx`, a gallery example in `src/app/gallery/ComponentExamples.tsx`, and its section in `docs/design-system/components.md` (research R-07; DS-12; FR-018)

## Phase 3: User Story 1 - Open a vehicle and read its history (P1)

**Goal**: A guarded vehicle screen reached from the table, with detail and history.

**Independent Test**: Open seeded vehicles from the table and by address.

- [X] T007 [US1] Create `src/features/vehicle/` base: index.ts, queryKeys.ts, useVehicle (data-model.md "Vehicle view"; research R-05; FR-004)
- [X] T008 [US1] Create `src/features/vehicle/VehicleDetails.tsx` and `ActionHistory.tsx` per contracts/ui.md "Vehicle screen", including the sold case (FR-005, FR-007; A-02, A-03)
- [X] T009 [US1] Create `src/features/vehicle/VehicleSection.tsx`: loading, error and ready states over vehicle and configuration (data-model.md "Vehicle view"; FR-015, FR-016)
- [X] T010 [US1] Create `src/app/VehiclePage.tsx` (header, back link, not-found view) and `src/app/useSignOutRedirect.ts`, use the hook in `src/app/DashboardPage.tsx`, add `/vehicles/:id` under RequireAuth in `src/app/routes.tsx` (research R-05, R-06; data-model.md "Return address"; FR-001, FR-003)
- [X] T011 [US1] Link the stock number cell in `src/features/inventory/InventoryTable.tsx` with a target passed from `src/app/DashboardPage.tsx` through `InventorySection.tsx` (research R-06; contracts/ui.md "Dashboard change"; FR-002, FR-017)
- [X] T012 [US1] Write `test/vehicle.test.tsx`: spec US1 scenarios 1–7 and edge cases for missing values, missing stock number, sold, unrecognised status, empty history, malformed ID and an address below a vehicle; AC-02, AC-08 (history), AC-27 and AC-29 (label) and AC-23 against the other store; remove AC-02, 27 and 29 from `quality/ac-pending.json`; update affected cases in `test/inventory.test.tsx` and `test/access.test.tsx`
- [X] T013 [US1] Extend `test/screens.test.tsx` so `/vehicles/:id` is asserted among the guarded screens and manager B gets not found for a store A vehicle (spec US1 scenario 8; FR-025)

## Phase 4: User Story 2 - Log an action (P2)

**Goal**: The action form, with one event per submission and a refreshed dashboard.

**Independent Test**: Log an action, check history, current action and dashboard row.

- [X] T014 [US2] Create `src/features/vehicle/useLogAction.ts`: mutation keyed by vehicle, `onActionLogged`, then vehicle invalidation; guard against a second start (research R-01, R-02; FR-011, FR-012, FR-014)
- [X] T015 [US2] Create `src/features/vehicle/ActionForm.tsx` and hold the draft and save status in `VehicleSection.tsx` (data-model.md "Draft.actionCode", "Draft.note", "Save"; contracts/ui.md "Card Log an action"; research R-04, R-09; FR-008–FR-011, FR-019)
- [X] T016 [US2] Export `useRefreshInventory` from `src/features/inventory/index.ts` and pass it as `onActionLogged` in `src/app/VehiclePage.tsx` (constitution XII; FR-012)
- [X] T017 [US2] Write `test/actionForm.test.tsx`: AC-08 (new event), AC-25, AC-26, AC-29 (not offered), AC-31 and AC-36; double-click and repeated presses during a delayed save create one event, also after leaving and returning; a second session logging while the screen is open leaves both events, latest current, no warning; the app refreshes the inventory once after a success and not after a failure; the inventory refresh invalidates inventory queries; remove AC-08, 26, 31 and 36 from `quality/ac-pending.json` (spec US2; FR-023, FR-024)

## Phase 5: User Story 3 - Honest failures (P3)

**Goal**: Clear failures that keep typed text.

**Independent Test**: Force delays and errors and change policy while the screen is open.

- [X] T018 [US3] Complete failure handling in `src/features/vehicle/useLogAction.ts` and `ActionForm.tsx` (research R-03; data-model.md "Save"; contracts/ui.md "Messages"; FR-010, FR-013)
- [X] T019 [US3] Write `test/actionFailures.test.tsx`: spec US3 scenarios 1–6, each message, nothing sent for an invalid draft, no automatic retry, session end during a save, configuration failure, and draft kept through a failed refresh and retry

## Phase 6: Polish and checks

- [X] T020 Add J1 steps 5–7 to the J1 journey and add J2 and J4 in `e2e/journeys.spec.ts` (J2 gets the store B vehicle address without the sign-out button, so C-42 still fails exactly two journeys), with a real double-click during a delayed save in `e2e/actions.spec.ts`; move the J1 title used by C-42 in `quality/violations/cases.js` with it (FR-022, FR-023)
- [X] T021 [P] Add the vehicle screen (ready, sold, invalid form, failed save, not found) to `e2e/a11y.spec.ts`, `e2e/keyboard.spec.ts` and `e2e/layout.spec.ts` (FR-019; spec edge case on narrow screens)
- [X] T022 Add C-43, C-44 and C-45 to `quality/violations/cases.js` and extend the required IDs to C-45 in `scripts/violations.js` (spec Check Inventory; FR-027)
- [X] T023 Rewrite the dashboard and gallery images in `e2e/__screenshots__/` with `pnpm test:visual:update` and review each difference (FR-026)
- [X] T024 [P] Record in `docs/system-design.md` the idempotency key as backend work and the mock sign-in decision with its unresolved question and constitution V (FR-020, FR-021)
- [X] T025 Update `docs/system-design.md` §6, `docs/frontend-plan.md` §3.4, `docs/design-system/rules.md`, `patterns.md`, `README.md`, `packages/mock-api/README.md` and `CLAUDE.md` where this phase makes them wrong (FR-028)
- [ ] T026 Run quickstart.md, `pnpm check`, `pnpm test:e2e`, `pnpm test:visual` and `pnpm check:violations`; confirm `quality/ac-pending.json` is empty

## Dependencies

Setup → Foundational → US1 → US2 → US3 → Polish. US2 needs the screen of US1; US3 needs the form of US2. `[P]` tasks touch separate files: T003–T005, T021, T024.

## Strategy

US1 alone is a usable read-only screen. US2 delivers the phase's purpose. All three ship in one pull request.

## Phase 7: Convergence

- [X] T027 Return from a vehicle to a later page in `apps/web/test/vehicle.test.tsx`, not only the first, per US1/AC6 (partial)
