# Tasks: Phase 10 Inventory Reads

**Input**: [spec.md](spec.md), [plan.md](plan.md)

**Tests**: criteria and isolation are test-first.

## Phase 1: Tests

- [X] T001 `apps/api/test/integration/support/fixtures.ts`: seed data built from a few fields
- [X] T002 [US1] `integration/inventory.test.ts`: AC-01, 02, 04, 06, 16, 17, 18, 19, 20, 32, 35 and the edge cases
- [X] T003 [US2] `integration/dataQuality.test.ts`: AC-13, AC-14
- [X] T004 [US3] Add the three routes to `integration/isolationCases.ts`, with the other store's vehicles as markers

## Phase 2: Implementation

- [X] T005 [US2] Row-ordered IDs in `modules/inventory/application/importRows.ts`
- [X] T006 [US1] `modules/inventory/` ports, reads, repository and routes
- [X] T007 [US1] `modules/actions/`: the `CurrentActions` implementation
- [X] T008 [US1] Join them in `app/{server,composition}.ts` and `test/support/server.ts`

## Phase 3: Documents and checks

- [X] T009 Remove the 13 IDs from `quality/ac-pending-api.json`; update `docs/system-design.md`, `docs/backend-plan.md`, `README.md`
- [ ] T010 Run every check command
