# Tasks: Phase 9 Sessions and Isolation

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [contracts/api.md](contracts/api.md)

**Tests**: authentication, isolation, order of checks and logging are test-first.

## Phase 1: Setup

- [ ] T001 Add the four pinned plugins to `apps/api/package.json`; add `SESSION_SECRET` and `COOKIE_SECURE` to `apps/api/src/shared/config/settings.ts` and `.env.example`, test-first (FR-010)

## Phase 2: Tests first

- [ ] T002 [US1] `apps/api/test/integration/auth.test.ts`: sign-in, refusals, limit, session expiry and renewal, new ID, logout, `login` activity, edge cases
- [ ] T003 [US2] `apps/api/test/unit/routeTable.test.ts` and `integration/isolation.test.ts` with `isolationCases.ts`: AC-22, token order, own store only (FR-002, FR-003, FR-009)
- [ ] T004 [US3] `apps/api/test/integration/logging.test.ts`: request IDs, security events, no secret in any log, also on a database error (FR-007, FR-008)

## Phase 3: Implementation

- [ ] T005 [US3] `shared/http/apiError.ts`, `app/plugins/errors.ts`, `app/plugins/logging.ts`
- [ ] T006 [US1] `modules/auth/`: ports, `application/login.ts`, `infrastructure/{accounts,sessionStore}.ts`, `index.ts`; `shared/activityLog.ts`, `shared/db/{activityLog,scope}.ts`
- [ ] T007 [US2] `shared/{requestContext}.ts`, `shared/http/route.ts`, `app/plugins/{session,authentication}.ts`
- [ ] T008 [US1] `modules/auth/http/routes.ts`, `app/config.ts`, `app/{server,composition,main}.ts` until T002–T004 pass

## Phase 4: Checks and documents

- [ ] T009 Violation case C-56 in `quality/violations/cases.js`; require cases up to C-56; remove AC-22 from `quality/ac-pending-api.json`
- [ ] T010 [P] Update `README.md`, `docs/system-design.md`, `docs/backend-plan.md`
- [ ] T011 Run the quickstart and every check command

## Dependencies

T001 → T002–T004 → T005–T008 → T009–T011.
