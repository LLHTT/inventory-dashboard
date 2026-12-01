# Tasks: Phase 11 Vehicle and Actions

**Input**: [spec.md](spec.md), [plan.md](plan.md), [contracts/api.md](contracts/api.md)

**Tests**: rules and isolation test-first; the form after.

## Phase 1: Contracts and data

- [ ] T001 Add the header, key shape and conflict code to `packages/contracts/src/`
- [ ] T002 Add the column and unique index in `apps/api/src/shared/db/`, migration 0002

## Phase 2: Tests

- [ ] T003 [US1] `apps/api/test/integration/vehicle.test.ts`: AC-08, 24 to 29, 31, 34, 36 and edge cases
- [ ] T004 [US2] AC-09, AC-23, AC-30 and the probe log; add the routes to `isolationCases.ts`
- [ ] T005 [US3] `integration/idempotency.test.ts`

## Phase 3: Implementation

- [ ] T006 [US1] `modules/inventory` vehicle lookup and probe; `modules/auth` display names
- [ ] T007 [US1] `modules/actions` use case, queries, routes; join in `app/`
- [ ] T008 [US3] Mock rule with tests in `packages/mock-api`
- [ ] T009 [US3] One key per submission in `apps/web`, with tests

## Phase 4: Documents and checks

- [ ] T010 Empty `quality/ac-pending-api.json`; update `docs/domain/data-model.md`, `docs/system-design.md`, `docs/backend-plan.md`, `README.md`, mock README
- [ ] T011 Run every check command
