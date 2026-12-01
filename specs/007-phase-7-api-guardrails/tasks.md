# Tasks: Phase 7 API Guardrails

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [contracts/checks.md](contracts/checks.md), [quickstart.md](quickstart.md)

**Tests**: the checks' own rules (`scripts/tests`) are written first. Framework and setup code is tested after ([backend plan](../../docs/backend-plan.md) §6). No acceptance criterion is claimed.

## Phase 1: User Story 1 - Violation time (P1)

**Independent test**: `pnpm check:violations` rejects all cases; three CI parts each under 8 minutes. These tasks come first, as two commits.

- [ ] T001 [US1] Write failing tests in `scripts/tests/commands.test.js` for which violation commands the runner accepts (FR-002; research R2): a step of `pnpm check`, `pnpm test` followed only by test files, a browser test; refused: options, other paths, other scripts
- [ ] T002 [US1] Add `scripts/lib/commands.js` and use it in `scripts/violations.js`; the first run without violations stays the full `pnpm check`
- [ ] T003 [US1] Narrow the 11 `pnpm test` cases in `quality/violations/cases.js` to the files of research R2, keeping every `expect`; run `pnpm check` and `pnpm check:violations`; commit (FR-001)
- [ ] T004 [US1] Split the violation job in `.github/workflows/ci.yml` into three parts, timeout still 10; commit (FR-003, FR-004)
- [ ] T005 [US1] Push the branch, open a draft pull request, and record the job times of this run beside the baseline of research R1, for `evidence.md` (FR-005)

## Phase 2: Setup

- [ ] T006 Create `apps/api/package.json` (pinned versions and the two workspace packages of [plan](plan.md)) and `apps/api/tsconfig.json`; run `pnpm install`; add `allowBuilds` to `pnpm-workspace.yaml` only if the install asks
- [ ] T007 Add `apps/api` unit tests to the `node` project of `vitest.config.ts`, and add `vitest.api.config.ts` (integration folder only, serial, `allowOnly: false`), script `test:api` in `package.json`, and both configurations to `tsconfig.json`

## Phase 3: User Story 2 - Backend slice (P1)

**Independent test**: [quickstart.md](quickstart.md) steps 1–8.

- [ ] T008 [US2] Add `docker-compose.yml` (`db` only, image by digest, `127.0.0.1:${DB_PORT:-5432}`, TCP health check), `docker/db-init.sql`, `.env.example`, and `.env` to `.gitignore` (FR-009, FR-010)
- [ ] T009 [P] [US2] Add `apps/api/src/shared/config/settings.ts`: validate the settings of contracts/checks.md, name each bad one, no default (FR-009)
- [ ] T010 [P] [US2] Add `apps/api/src/shared/db/client.ts`: pool with 2 s limits and an error listener, `ping`, `close` (FR-007)
- [ ] T011 [US2] Add `apps/api/src/app/health.ts`, `server.ts` and `main.ts`: `GET /api/health` per contracts/checks.md, graceful stop, listen on `127.0.0.1` (FR-006 to FR-008)
- [ ] T012 [P] [US2] Add `apps/api/drizzle.config.ts`, `src/shared/db/schema/index.ts` (empty), `src/shared/db/migrations/`, `src/shared/db/migrate.ts`, `src/cli/migrate.ts` and the `db:generate`, `db:migrate`, `start` scripts (FR-011)
- [ ] T013 [P] [US2] Test in `apps/api/test/unit/settings.test.ts`: each missing or invalid setting is named
- [ ] T014 [P] [US2] Test in `apps/api/test/unit/health.test.ts`: 503 envelope for a closed port and for a server that never answers, within 5 s, with no connection detail (SC-004)
- [ ] T015 [US2] Add `apps/api/test/integration/globalSetup.ts` (fails without the database; refuses a name not ending in `_test`), `health.test.ts` (200 after a query) and `migrate.test.ts` (runs twice) (FR-012)

## Phase 4: User Story 3 - Architecture rules (P2)

**Independent test**: cases C-47 to C-54 are rejected.

- [ ] T016 [US3] Add `./shared`, `./inventory`, `./actions` to `exports` of `packages/domain/package.json` (FR-015)
- [ ] T017 [US3] Add rules C-47 to C-54 of contracts/checks.md to `.dependency-cruiser.cjs` (FR-014)
- [ ] T018 [US3] Add violation cases C-47 to C-54, with both the rejected import and its target files, to `quality/violations/cases.js`; extend C-01 and C-17 to the backend (FR-017)

## Phase 5: User Story 4 - Backend coverage (P2)

**Independent test**: case C-55 is rejected.

- [ ] T019 [US4] Write failing tests in `scripts/tests/ac-coverage.test.js` for the backend rules of [backend plan](../../docs/backend-plan.md) §6 (FR-016)
- [ ] T020 [US4] Implement them in `scripts/checks/ac-coverage.js` and add `quality/ac-pending-api.json` with the 31 IDs
- [ ] T021 [US4] Add case C-55 to `quality/violations/cases.js`

## Phase 6: CI, documents and verification

- [ ] T022 Add case C-46, let `scripts/violations.js` and `scripts/lib/commands.js` accept `pnpm test:api` with its own first run, and require cases up to C-55 (FR-017)
- [ ] T023 In `.github/workflows/ci.yml` add the `api` job, start the database in the violation jobs, and make `ci` require `api` (FR-013, FR-018)
- [ ] T024 [P] Add the Compose, database, migration and backend test configuration to `.github/CODEOWNERS` (FR-019)
- [ ] T025 [P] Update `README.md`, `CLAUDE.md`, `docs/system-design.md` (§1.1, §7 commands and settings) and `docs/backend-plan.md` where inaccurate (FR-020)
- [ ] T026 Run [quickstart.md](quickstart.md) steps 1–9; run `pnpm check`, `pnpm test:e2e`, `pnpm test:visual`, `pnpm test:api`, `pnpm check:violations` (SC-003 to SC-006, FR-021). After the push, record the final CI job times, each under 8 minutes (SC-001, SC-002, FR-005)

## Dependencies

T001–T005 first. T006 → T007 → T008–T015 → T016–T018 → T019–T021 → T022 → T023 → T026. T024 and T025 can run after T015. T009, T010, T012 and T013 touch different files.

## Implementation strategy

Story 1 ships value alone and frees the time the later checks need. Story 2 meets the slice of the phase's "Done when"; Stories 3 and 4 complete it. Step 10 of the quickstart is checked on the pull request.
