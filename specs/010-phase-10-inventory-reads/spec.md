# Feature Specification: Phase 10 Inventory Reads

**Feature Branch**: `phase-10-inventory-reads` · **Created**: 2026-12-01

**Status**: Approved in advance by the project owner (2026-12-01, run of phases 7–12)

**Input**: Phase 10 row of [backend plan](../../docs/backend-plan.md) §8, with §5 and §6; [system design](../../docs/system-design.md) §3.5, §4; ADR-0010, 0011; [route registry](../../packages/contracts/src/routes.ts).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See the aging list and its figures (Priority: P1)

A signed-in manager gets the store's unsold vehicles, aging first, with KPIs over the filtered set, the last sync time and the synthetic mark, and can filter by make, model and days.

**Independent Test**: Load fixed rows, call the list and compare.

**Acceptance Scenarios**: AC-01, AC-02, AC-04, AC-06, AC-16, AC-18, AC-19, AC-20, AC-35 of the [acceptance tests](../../docs/domain/acceptance-tests.md).

### User Story 2 - See what is wrong with the data (Priority: P1)

**Acceptance Scenarios**: AC-13, AC-14.

### User Story 3 - Nothing of another store (Priority: P1)

**Acceptance Scenarios**: AC-17; AC-22 for the three new routes.

### User Story 4 - Use is recorded (Priority: P2)

**Acceptance Scenarios**: AC-32.

### Edge Cases

- A page past the last: no rows, the right total.
- A bad, unknown or repeated query parameter: `VALIDATION`.
- A listed vehicle without a date: last in the list, absent from a days filter.
- A refused request records no view. A view that cannot be recorded fails the request.

## Requirements *(mandatory)*

- **FR-001**: The API MUST serve the inventory, facets and data-quality routes as the registry defines them, for the session's store only.
- **FR-002**: Days, aging, filters, order and KPIs MUST come from the domain functions; the database limits rows by store and status only (ADR-0011).
- **FR-003**: Each listed vehicle MUST carry its current action through the `CurrentActions` port, in one query for the page (ADR-0010).
- **FR-004**: Each answered list MUST record a `dashboard_view` activity.
- **FR-005**: Only the contracted fields MUST leave the API.
- **FR-006**: Each new route MUST be in the isolation tests.
- **FR-007**: The Phase 10 criteria MUST pass against the database and leave the backend pending list.

## Success Criteria *(mandatory)*

- **SC-001**: The 13 criteria of this phase pass.
- **SC-002**: No answer to one store holds a record of the other.

## Assumptions

- **A-01**: Every load is synthetic (the loader refuses other data), so the list always says `synthetic: true`.
- **A-02**: Vehicle and exception IDs of one load rise with the row number, so that ties in the list and the data-quality list keep the row order, as in the mock.
- **A-03**: A store with data but no sync run cannot happen after a load; it answers `INTERNAL`.
- **A-04**: No new dependency.

## Out of Scope

Vehicle detail and action logging (Phase 11); the web app on the API (Phase 12).
