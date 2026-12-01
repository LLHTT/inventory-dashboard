# Feature Specification: Phase 7 API Guardrails

**Feature Branch**: `phase-7-api-guardrails`

**Created**: 2026-12-01

**Status**: Approved, 2026-12-01 (assumptions A-01 to A-10 accepted; early push for CI times approved)

**Input**: User description: "Phase 7, API guardrails, from docs/backend-plan.md §8. Owner guidance: do the violation check time changes (§7) first, as separate commits, and report CI job times before and after; keep the timeout at 10 minutes; keep the skeleton minimal (only what the Phase 7 row needs, free tools, no later-phase features); at the gate, list new dependencies with pinned versions and every change to a protected path."

The users of this phase are the developers who build the backend in phases 8–12 and the project owner who reviews it. It adds no screen and no business rule. The order of work, structure, test layers and checks come from [`docs/backend-plan.md`](../../docs/backend-plan.md) §4, §6 and §7, [`docs/system-design.md`](../../docs/system-design.md) §2, §4 and §7, [ADR-0001](../../docs/adr/0001-stack.md) and [ADR-0007](../../docs/adr/0007-backend-modules.md). They are linked, not redesigned.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The violation proof stays within its time budget (Priority: P1)

The owner gets the proof that every check rejects a violation in less time, with room for the checks the backend adds.

**Why this priority**: The slowest job is close to its limit before any backend code exists. The owner asked for it first.

**Independent Test**: With only this story, run the violation proof locally and in CI: every case is still rejected, and each job is faster.

**Acceptance Scenarios**:

1. **Given** a violation that makes a test fail, **When** the proof runs it, **Then** only the test files that must fail are run, and the case still requires the expected failure.
2. **Given** the proof starts, **When** no violation is applied yet, **Then** the full check suite must pass first, as before.
3. **Given** CI, **When** the violation cases run, **Then** they are split into three parts and every case runs in exactly one part.
4. **Given** a case whose command is not an allowed check, or a narrowed command that carries anything but test files, **When** the proof starts, **Then** it refuses to run.
5. **Given** a narrowed case whose tests pass despite the violation, or that finds no test to run, **When** the proof runs, **Then** the case is reported as failed.

---

### User Story 2 - The backend slice runs against a real database (Priority: P1)

A developer starts the local database, runs the backend tests and starts the API. The API reports whether it can reach its database.

**Why this priority**: It proves the whole path (process, database, tests, CI) before any feature depends on it.

**Independent Test**: From a clean clone with Docker, start the database, run the backend tests, start the API and ask for its health; stop the database and ask again.

**Acceptance Scenarios**:

1. **Given** a running database, **When** health is requested without a session, **Then** the answer is 200 with status `ok`, after a query to the database.
2. **Given** a database that is down or does not answer, **When** health is requested, **Then** the answer is 503 within a few seconds, in the standard error form, with no stack trace or connection detail.
3. **Given** a missing or invalid setting, **When** the API starts, **Then** it stops and names the setting; no default is used.
4. **Given** a new local database, **When** it starts for the first time, **Then** it holds the development database and the separate test database.
5. **Given** the migration command, **When** it runs twice against the same database, **Then** both runs succeed.
6. **Given** no database, **When** the backend tests run, **Then** they fail; they are never skipped.
7. **Given** CI, **When** a change is proposed, **Then** a database job runs the backend tests and the required status passes only if it passed.

---

### User Story 3 - The architecture rejects violations from the first line (Priority: P2)

A developer who breaks a module, layer or package boundary is told so by a check.

**Why this priority**: The rules cost least before code exists, but the slice (Story 2) gives them something to guard.

**Independent Test**: Apply one deliberate violation for each new rule and see the owning check fail with that rule's name.

**Acceptance Scenarios**:

1. **Given** a module that imports another module other than through its public entry, or against the allowed directions, **When** the architecture check runs, **Then** it fails.
2. **Given** an inner layer that imports an outer layer, **When** the check runs, **Then** it fails.
3. **Given** code outside the data access layer and the seed tool that imports a database library, **When** the check runs, **Then** it fails.
4. **Given** a module that imports another module's table definitions, **When** the check runs, **Then** it fails.
5. **Given** the app layer or a module that imports the seed module, **When** the check runs, **Then** it fails.
6. **Given** the web app that imports the backend, **When** the check runs, **Then** it fails.
7. **Given** a backend module that imports business rules outside the shared folder and its own, **When** the check runs, **Then** it fails.

---

### User Story 4 - Backend coverage is tracked separately (Priority: P2)

The owner sees which acceptance criteria are still unproven for the backend, apart from what the mock simulates.

**Why this priority**: Phases 8–11 remove their criteria from this list, so it must exist before them.

**Independent Test**: Change the backend pending list or a backend test name wrongly and see the coverage check fail.

**Acceptance Scenarios**:

1. **Given** the coverage check, **When** it runs, **Then** it reports the backend criteria covered and pending apart from the frontend ones.
2. **Given** a backend criterion that has no backend test and is not on the backend pending list, **When** the check runs, **Then** it fails.
3. **Given** a criterion on the backend pending list that a backend test claims, or an unknown, repeated or untracked ID on the list, **When** the check runs, **Then** it fails.
4. **Given** a test that exists only against the mock, **When** the check runs, **Then** it does not count for the backend.
5. **Given** a backend test named "(simulated)", **When** the check runs, **Then** it fails.

### Edge Cases

- The database port is already used on the developer's machine: the port can be changed in the local settings, without editing a committed file.
- The database accepts a connection but never answers: health still answers 503 within the time limit.
- The database comes back after an outage: health answers 200 again without an API restart.
- A backend test file is placed outside the integration folder: it still runs, as part of the checks that need no database.
- The violation proof needs the backend tests but no database is running: it stops before applying any violation.
- An interrupted violation run restores the files, as today.
- Docker is absent: `pnpm check` still passes.

## Requirements *(mandatory)*

### Functional Requirements

**Violation check time** (first, in separate commits)

- **FR-001**: A violation case whose proof is a failing test MUST run only the test files that must fail, and MUST still require the expected failure.
- **FR-002**: The runner MUST accept a narrowed test command only if it names test files and nothing else, and MUST keep the full check suite as its first run without violations.
- **FR-003**: CI MUST split the violation cases into three parts. No case may be skipped or run only for some changes.
- **FR-004**: Each CI job MUST finish in under 8 minutes. The job timeout stays at 10 minutes.
- **FR-005**: The phase record MUST give CI job times before the phase, after the time changes alone, and at the end of the phase.

**Backend slice**

- **FR-006**: The repository MUST hold a backend application with the folder structure of system design §7, containing only the parts this slice uses.
- **FR-007**: The API MUST answer `GET /api/health` without a session: 200 `{status: "ok"}` after a successful database query, and 503 when the database is down or does not answer within 2 seconds.
- **FR-008**: The 503 answer MUST use the existing error form with code `INTERNAL` and a request ID, and MUST NOT reveal connection details or stack traces. The shared contracts do not change.
- **FR-009**: The API MUST validate the settings it reads at start and fail fast, naming the setting. No secret is committed; an example file lists the settings with development values.
- **FR-010**: A Compose file MUST provide the database, with separate development and test databases, reachable from the developer's machine only.
- **FR-011**: Migration tooling MUST be able to generate and apply migrations. This phase adds no table.
- **FR-012**: A separate command MUST run the backend tests against the test database, serially, and MUST fail when the database is unavailable. `pnpm check` MUST keep running without Docker, and MUST include the backend tests that need no database.
- **FR-013**: CI MUST gain a database job that runs the backend tests, and the required `ci` job MUST require it.

**Checks**

- **FR-014**: The architecture check MUST enforce the rules of Story 3.
- **FR-015**: The domain package MUST expose `shared`, `inventory` and `actions` as separate entry points; the existing entry stays for the mock.
- **FR-016**: The coverage check MUST track backend criteria as [`docs/backend-plan.md`](../../docs/backend-plan.md) §6 states, from a new backend pending list that starts with all 31 criteria listed there.
- **FR-017**: Each new check MUST have a violation case. Type, lint and test checks MUST be shown to cover the backend. A backend violation MUST use a check that needs no database where one can prove the rule.
- **FR-018**: Every violation job MUST have the database that its cases need.
- **FR-019**: `CODEOWNERS` MUST cover the Compose, database and migration configuration and the backend test configuration.
- **FR-020**: Documents this phase makes inaccurate MUST be updated.
- **FR-021**: No existing check may be disabled, skipped or weakened.

### Out of scope

Tables, constraints, triggers, password hashing, seed and reset (Phase 8). Sessions, CSRF, sign-in limit, request context, store scoping, error handling for other routes, request ID reuse, log redaction, security events and the route-table test (Phase 9). Inventory, vehicle and action routes (Phases 10–11). Application containers, the web app's switch to the API and the smoke test (Phase 12). Reading the policy configuration file (Phase 8, its first use). Plugins and libraries that no part of this slice uses.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every CI job of the phase's final run finishes in under 8 minutes.
- **SC-002**: The slowest violation job is faster than the 531 seconds of the last pull request before this phase.
- **SC-003**: 100% of the violation cases, old and new, are rejected.
- **SC-004**: With the database up, health answers `ok`; with it down, it answers 503 within 5 seconds.
- **SC-005**: The existing frontend tests, browser tests and approved images pass unchanged.
- **SC-006**: From a clean clone with Docker, a developer reaches passing backend tests with three commands: install, start the database, run the tests.

## Assumptions

Each was confirmed at the gate.

- **A-01**: `fastify-type-provider-zod` is added in Phase 9, with the first route that has input, not now. It also requires two further packages as peers.
- **A-02**: `config/app.config.json` is read from Phase 8. This slice needs no policy value.
- **A-03**: The 503 body is the standard error envelope with code `INTERNAL` (FR-008), because the contracts stay unchanged. The time limit for the database is 2 seconds.
- **A-04**: The example settings file lists only the settings read now: database address, application environment, port and log level. Session settings join in Phase 9.
- **A-05**: Table ownership is enforced by file: each module may import only its own table definitions. No such file exists yet. A query that reaches another module's table some other way stays a matter for review.
- **A-06**: No empty module folders are created. Each module appears with its first code; the rules already apply to their paths.
- **A-07**: The backend tests' violation case needs a database, so the violation jobs start it too. All other new cases need none.
- **A-08**: Compose defines the database only; the application containers come in Phase 12. CI uses the same Compose file.
- **A-09**: No backend criterion is claimed in this phase. Both pending lists change only by adding the backend list.
- **A-10**: Local use needs Docker with the Compose plugin, as `docker compose`.

## Dependencies

- Phase 0 of the backend plan is merged into `main`.
- Docker and the Node version of `.nvmrc`.
