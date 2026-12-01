# Tasks: Phase 8 Database and Seed

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [contracts/commands.md](contracts/commands.md), [quickstart.md](quickstart.md)

**Tests**: loader, reset, constraints and hashing are test-first ([backend plan](../../docs/backend-plan.md) §6). Schema and file reading are tested after.

## Phase 1: Foundational

- [X] T001 Add the tables in `apps/api/src/shared/db/schema/{auth,inventory,actions,activity,index}.ts` with the plan's physical model. Every field, with its required flag and constraints, follows [data model](../../docs/domain/data-model.md): `store.{id,name,timezone}`, `user.{id,store_id,login_identifier,credential,display_name,created_at}`, `vehicle.{id,store_id,vin,vin_flag,stock_number,make,model,model_year,inventory_type,source_status,status,in_stock_since,list_price,raw_row,dq_codes}`, `action_event.{id,store_id,vehicle_id,user_id,action_code,note,created_at,in_stock_since_at_event,days_in_stock_at_event,threshold_at_event}`, `sync_run.{id,store_id,finished_at,rows_received,rows_stored,rows_excepted}`, `import_exception.{id,store_id,sync_run_id,raw_row,reason}`, `baseline_snapshot.{store_id,taken_at,threshold,aging_count,aging_value}`, `activity_event.{id,store_id,user_id,type,created_at}`; plus `session`
- [X] T002 Add `apps/api/test/integration/support/database.ts`: migrate and empty the test database
- [X] T003 Write failing tests in `apps/api/test/integration/schema.test.ts` and `appendOnly.test.ts` (cross-store links, counts, enums, shared VIN allowed; update and delete refused)
- [X] T004 Generate migration 0000 and add the custom trigger migration 0001 in `apps/api/src/shared/db/migrations/` until T003 passes

## Phase 2: User Story 1 - Load (P1)

**Independent test**: quickstart steps 1–3.

- [X] T005 [P] [US1] Add `seed/` files per contracts/commands.md with the mock's stores, accounts, rows and events; add `packages/mock-api/test/seedParity.test.ts`
- [X] T006 [P] [US1] Write failing `apps/api/test/unit/passwordHasher.test.ts`, then `modules/auth/{index.ts,application/ports.ts,infrastructure/scryptPasswordHasher.ts}` (research R1)
- [X] T007 [P] [US1] Write failing `apps/api/test/unit/policy.test.ts`, then `shared/config/policy.ts`
- [X] T008 [P] [US1] Write failing `apps/api/test/unit/importRows.test.ts`, then `modules/inventory/{index.ts,application/importRows.ts}`: `importRows`, `takeBaseline` over domain functions
- [X] T009 [US1] Write failing `apps/api/test/integration/loadSeed.test.ts` for AC-10, AC-11, AC-33, the counts and the spec's edge cases
- [X] T010 [US1] Add `modules/seed/` (`application/loadSeed.ts`, `ports.ts`, `infrastructure/seedFiles.ts`, `seedStore.ts`, `index.ts`), `cli/seed.ts` and script `seed` until T009 passes

## Phase 3: User Story 3 - Reload (P3)

**Independent test**: quickstart steps 5–6.

- [X] T011 [US3] Write failing `apps/api/test/integration/reset.test.ts` for AC-12, including the command's exit codes and that no route resets
- [X] T012 [US3] Add `modules/seed/application/resetDatabase.ts`, `infrastructure/databaseReset.ts`, `cli/reset.ts` and script `db:reset` until T011 passes

User Story 2 (stored history) is delivered by T003 and T004.

## Phase 4: Checks and documents

- [X] T013 Write failing tests in `scripts/tests/ac-coverage.test.js`, then replace `DEFERRED` with `BACKEND_ONLY` in `scripts/checks/ac-coverage.js`; update its violation case in `quality/violations/cases.js`; remove AC-10, 11, 12, 33 from `quality/ac-pending-api.json` (FR-011, research R8)
- [X] T014 [P] Update `README.md`, `CLAUDE.md`, `.env.example` if needed, `docs/system-design.md` (§1.1, §7) and `docs/backend-plan.md`
- [ ] T015 Run quickstart.md, `pnpm check`, `pnpm test:e2e`, `pnpm test:visual`, `pnpm test:api`, `pnpm check:violations`

## Dependencies

T001–T004 → T005–T010 → T011–T012 → T013 → T014–T015. T005–T008 are independent. `pnpm check:ac` rejects the new test names until T013, so T009–T013 are committed together.
