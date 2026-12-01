# Feature Specification: Phase 11 Vehicle and Actions

**Feature Branch**: `phase-11-vehicle-and-actions` · **Created**: 2026-12-01

**Status**: Approved in advance by the project owner (2026-12-01, run of phases 7–12)

**Input**: Phase 11 row of [backend plan](../../docs/backend-plan.md) §8, with §5 and §6; [system design](../../docs/system-design.md) §3.6, §4, §5; ADR-0003, 0010; [actions](../../docs/domain/actions.md).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See a vehicle and log an action (Priority: P1)

**Acceptance Scenarios**: AC-08, 24, 25, 26, 27, 28, 29, 31, 34, 36 of the [acceptance tests](../../docs/domain/acceptance-tests.md).

### User Story 2 - Nothing of another store, nothing rewritten (Priority: P1)

**Acceptance Scenarios**: AC-09, AC-23, AC-30; AC-22 for the two new routes. A refused request for another store's record is logged as `authz.cross_store_denied`.

### User Story 3 - Retry without a second event (Priority: P2)

A manager whose answer was lost saves again and gets one event.

**Acceptance Scenarios** ([plan](../../docs/backend-plan.md) §5):

1. **Given** a saved action, **When** the same key and content (vehicle, code, note) arrive again, **Then** the answer is 201 with the original event, also if the vehicle no longer ages.
2. **Given** a saved action, **When** the same key arrives with other content, **Then** 409 `IDEMPOTENCY_CONFLICT` and nothing is created.
3. **Given** concurrent requests with one key, **Then** one event results.
4. **Given** the form, **When** the same content is saved again after a failure, **Then** the same key is sent; changed content gets a new key.

### Edge Cases

- An ID that is no ID at all: `NOT_FOUND`.
- A blank note is stored as no note. A note with a zero byte: `VALIDATION`.
- A malformed key: `VALIDATION`. No key: each request creates an event.
- Another user with the same key: a separate event.

## Requirements *(mandatory)*

- **FR-001**: The API MUST serve vehicle detail and action logging as the registry defines them, for the session's store only.
- **FR-002**: Order of refusals for logging: session, token, input, then the action code, the vehicle, its aging ([plan](../../docs/backend-plan.md) §5).
- **FR-003**: An event MUST take user and store from the session, and time, entry date, days and threshold from the server (MR-03).
- **FR-004**: The action log MUST only be listed and appended to.
- **FR-005**: The idempotency key MUST be optional, unique for each user and held by a database constraint.
- **FR-006**: The contracts, mock and form MUST follow the same key rule.
- **FR-007**: Every route MUST be in the isolation matrix.
- **FR-008**: `quality/ac-pending-api.json` MUST be empty.

## Success Criteria *(mandatory)*

- **SC-001**: All backend criteria pass.
- **SC-002**: Saving the same draft again after a failure creates no second event. A save made after leaving the vehicle is a new submission.

## Assumptions

- **A-01**: A known key is answered before the code and vehicle checks, so a retry also succeeds after the code was retired. The plan states this only for a vehicle that no longer ages.
- **A-02**: A key is 8 to 128 letters, digits, hyphens or underscores.
- **A-03**: The form's key lives as long as its draft: leaving the vehicle or reloading starts a new one.
- **A-06**: A note holding a zero byte or half a two-part character is refused by the contract: it cannot be stored as sent.
- **A-04**: Events are ordered by server time, then ID; two events of one instant have a fixed but arbitrary order.
- **A-05**: No new dependency. No visible change to a screen.

## Out of Scope

The web app on the API (Phase 12).
