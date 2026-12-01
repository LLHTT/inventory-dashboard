# Feature Specification: Phase 9 Sessions and Isolation

**Feature Branch**: `phase-9-sessions-isolation` · **Created**: 2026-12-01

**Status**: Approved in advance by the project owner (2026-12-01, run of phases 7–12)

**Input**: Phase 9 row of [backend plan](../../docs/backend-plan.md) §8, with §5 and §6; [system design](../../docs/system-design.md) §3.4, §5, §9; ADR-0002, 0003, 0006, 0012; [route registry](../../packages/contracts/src/routes.ts).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sign in and out (Priority: P1)

A manager signs in with a demo account, the server remembers the session, and the manager signs out.

**Independent Test**: Call login, me, config and logout against a seeded database.

**Acceptance Scenarios**:

1. **Given** a demo account, **When** the manager signs in, **Then** the answer names the user and store, a session cookie is set that scripts cannot read, and a `login` activity is recorded.
2. **Given** an unknown name or a wrong password, **When** signing in, **Then** the same refusal is given.
3. **Given** 5 attempts in 15 minutes for one address and name, **When** a sixth comes, **Then** it is refused, and the limit lifts after the window.
4. **Given** a signed-in manager, **When** they sign out with the anti-forgery token, **Then** the session is removed at once.
5. **Given** a session idle for more than 8 hours, **When** used, **Then** it is refused.

### User Story 2 - No data without a session (Priority: P1)

**Independent Test**: Call every protected route without a session and compare the database before and after.

**Acceptance Scenarios**:

1. **AC-22** Given no valid session (never signed in, or signed out), when any data is requested or a write is submitted, then no data is returned and nothing is written.
2. **Given** a session, **When** a write lacks the right anti-forgery token, **Then** it is refused before its input is read.
3. **Given** two stores, **When** a manager reads their account or configuration, **Then** nothing of the other store appears.

### User Story 3 - Operate safely (Priority: P2)

**Acceptance Scenarios**:

1. **Given** any request, **Then** it has an ID, returned in a header and in error answers.
2. **Given** sign-in, sign-out, failures and a database error, **When** the logs are read, **Then** no password, cookie, session ID or token appears.
3. **Given** a failed sign-in or a refused unauthenticated call, **Then** a log line names the security event.

### Edge Cases

- A body that is not JSON, an unknown field, or another content type: `VALIDATION`.
- A forged or expired cookie: `UNAUTHENTICATED`, nothing written.
- A session whose account no longer exists: `UNAUTHENTICATED`, session removed.
- Signing in while signed in: the old session ends; the session ID changes.
- A login whose activity cannot be recorded: no session.
- An unknown path: `NOT_FOUND`.

## Requirements *(mandatory)*

- **FR-001**: The API MUST serve login, logout, me and config as the route registry defines them.
- **FR-002**: Every route MUST require a session unless it is login or health. A route added without saying so is protected.
- **FR-003**: Checks MUST run in the order session, anti-forgery token, input ([plan](../../docs/backend-plan.md) §5).
- **FR-004**: Sessions MUST be kept by the server, idle out after 8 hours, renew on each request, and get a new ID at sign-in.
- **FR-005**: The user and store of a request MUST come from the session only; reads MUST go through a store scope.
- **FR-006**: Sign-in MUST be limited to 5 attempts in 15 minutes per address and sign-in name.
- **FR-007**: Errors MUST use the shared envelope and never include a stack or internal detail.
- **FR-008**: Logs MUST follow [system design](../../docs/system-design.md) §9: request ID, user and store after authentication, redaction, `auth.login_failed`, `auth.unauthenticated`.
- **FR-009**: A test MUST fail when a registered route is outside the registry, is open without being allowed, or lacks an isolation case. A violation case MUST prove it.
- **FR-010**: Missing or invalid session settings MUST stop the API.

## Success Criteria *(mandatory)*

- **SC-001**: 100% of protected routes answer 401 without a session and write nothing.
- **SC-002**: No secret value appears in logs captured at the most verbose level.
- **SC-003**: AC-22 passes against the database.

## Assumptions

- **A-01**: `fastify-type-provider-zod` is not added: it requires `@fastify/swagger` and `openapi-types`, which no plan names. One helper checks input against the contracts.
- **A-02**: The sign-in limit uses the plugin's fixed window of 15 minutes from the first attempt, kept in memory: a restart clears it.
- **A-03**: The API trusts no proxy unless `TRUSTED_PROXY` names it; Phase 12 sets it. With `COOKIE_SECURE=true`, a sign-in that did not arrive over HTTPS fails and says why in the log.
- **A-04**: `COOKIE_SECURE=true` sends the cookie only over HTTPS; local runs use `false`.
- **A-05**: Expired sessions are deleted after a successful sign-in. A sign-in that fails leaves the browser's earlier session as it was.
- **A-08**: The sign-in limit counts the addresses of one IPv6 /64 network together, and keeps up to 100,000 counters.
- **A-06**: `authz.cross_store_denied` comes with the vehicle routes (Phase 11).
- **A-07**: New dependencies, all named by ADR-0002: `@fastify/cookie`, `@fastify/session`, `@fastify/csrf-protection`, `@fastify/rate-limit`.

## Out of Scope

Inventory, vehicle and action routes (Phases 10–11); the web app on the API (Phase 12).
