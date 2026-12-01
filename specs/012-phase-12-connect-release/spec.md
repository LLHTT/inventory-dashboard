# Feature Specification: Phase 12 Connect and Release

**Feature Branch**: `phase-12-connect-release` · **Created**: 2026-12-01

**Status**: Approved in advance by the project owner (2026-12-01, run of phases 7–12)

**Input**: Phase 12 row of [backend plan](../../docs/backend-plan.md) §8, with §4, §6, §7; [system design](../../docs/system-design.md) §3.2, §6, §7; [ADR-0013](../../docs/adr/0013-mock-for-frontend-tests.md).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Run the whole system (Priority: P1)

From a clean clone, one command starts the database, API and web app with the synthetic data loaded.

**Independent Test**: Clone, `docker compose up`, sign in.

**Acceptance Scenarios**:

1. **Given** a clean clone and Docker, **When** `docker compose up` runs, **Then** the app answers on this machine, migrated and seeded.
2. **Given** a loaded database, **When** it starts again, **Then** the seed refusal is logged, nothing changes and the app starts.
3. **Given** the running system, **When** journeys J1 and J2 ([frontend plan](../../docs/frontend-plan.md) §6) are run, **Then** they pass against the real API.

### User Story 2 - No mock in what is run (Priority: P1)

1. **Given** a production build, **When** it is checked, **Then** it holds no mock code and no service worker file, and a check fails otherwise.
2. **Given** the frontend tests, **When** they run, **Then** they use the mock, as before.

### User Story 3 - Develop against the API (Priority: P2)

1. **Given** the API running locally, **When** `pnpm dev` runs, **Then** the app uses it through one address.

### Edge Cases

- A seed that fails for another reason than a loaded database stops the API container.
- A reload of a screen's address serves the app.
- A client cannot choose the address the sign-in limit sees.

## Requirements *(mandatory)*

- **FR-001**: Only the Vite `mock` mode MUST set `VITE_API_MODE=mock`; browser and visual tests build in that mode.
- **FR-002**: A check in `pnpm check` MUST build the app for production and refuse mock code or the service worker file; a violation case MUST prove it.
- **FR-003**: Compose MUST run `db`, `api` (migrate, seed if empty, serve) and `web` (static app and `/api` proxy), publishing to this machine only.
- **FR-004**: The API MUST believe forwarded client addresses from the web container only.
- **FR-005**: A smoke test MUST run J1 and J2 against the containers, without touching the development database, and CI MUST require it.
- **FR-006**: Images MUST be pinned by digest. No secret beyond published development values.
- **FR-007**: Documents MUST describe the connected system.

## Success Criteria *(mandatory)*

- **SC-001**: A clean clone starts with `docker compose up` and no other step.
- **SC-002**: J1 and J2 pass against it.
- **SC-003**: The production build holds no mock.
- **SC-004**: Each CI job stays under 8 minutes.

## Assumptions

- **A-01**: `docker compose up` is for a local demonstration: HTTP on `127.0.0.1`, published development secrets, `APP_ENV=production` so that the reset is refused inside it. `docker compose down -v` empties it.
- **A-02**: The seed command gains `--if-empty`: on a loaded database it changes nothing and succeeds. Without it, the refusal still fails.
- **A-03**: The API gains an optional `API_HOST` setting, `127.0.0.1` when unset.
- **A-04**: Compose uses the private range `172.31.250.0/24` between web and API; `PROXY_SUBNET` and `PROXY_ADDRESS` change it.
- **A-05**: The running app has no mock mode: `pnpm dev` needs the API.
- **A-06**: The smoke journeys check what holds on any day: the real clock moves days in stock.
- **A-07**: New images: `node:22.23.3-alpine` and `nginx:1.28-alpine`. No new package.

## Out of Scope

Hosting, TLS and real authentication.
