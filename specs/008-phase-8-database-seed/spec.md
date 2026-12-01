# Feature Specification: Phase 8 Database and Seed

**Feature Branch**: `phase-8-database-seed`

**Created**: 2026-12-01

**Status**: Approved in advance by the project owner (2026-12-01, run of phases 7–12)

**Input**: Phase 8 row of [backend plan](../../docs/backend-plan.md) §8, with §4 and §6; [system design](../../docs/system-design.md) §3.3; ADR-0005, 0011, 0012; [data model](../../docs/domain/data-model.md); [business rules](../../docs/domain/business-rules.md).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Load the synthetic data (Priority: P1)

A developer loads the synthetic seed into an empty database with one command. Every received row is stored, each store gets one sync run and one baseline, and the demo accounts exist.

**Independent Test**: Run the loader on an empty database and compare the stored records with the seed files.

**Acceptance Scenarios**:

1. **AC-10** Given an empty database, when a load fails partway, then no data is written; and after a successful load completing at time T, the stored time that "last synced at" shows is T.
2. **AC-11** Given a non-empty database, when the loader runs, then it refuses and changes nothing.
3. **AC-33** Given a successful load, when time passes, the threshold changes or actions are logged, then each store still has exactly one baseline with the aging count, aging value and threshold of load time.

### User Story 2 - Trust the stored history (Priority: P2)

The database itself refuses to change or remove a logged event, and refuses a record that mixes two stores.

**Independent Test**: Run direct statements against a loaded database.

**Acceptance Scenarios**:

1. **Given** a stored action or activity event, **When** it is updated or deleted by direct statement, **Then** the database refuses and the record is unchanged.
2. **Given** two stores, **When** an event or import exception would link records of different stores, **Then** the database refuses it.
3. **Given** a sync run whose received count differs from stored plus excepted, **When** it is written, **Then** the database refuses it.

### User Story 3 - Reload during development (Priority: P3)

A developer empties the database and loads it again.

**Independent Test**: Load, reset, load.

**Acceptance Scenarios**:

1. **AC-12** Given a loaded database, when the reset runs with the environment set to development, then the database is empty and the loader succeeds; with any other value, or none, it refuses and changes nothing; and no application interface can trigger it.

### Edge Cases

- A seed directory without the synthetic mark: the loader refuses.
- A seed file that is missing, malformed or has another column header: the load fails and writes nothing.
- A blank line inside an inventory file is a received row: it is stored as an import exception.
- A seed event that names no vehicle, or more than one, a user of another store, an unconfigured action code or a future time: the load fails.
- Two loads at the same time: one succeeds, the other refuses.
- A database without the tables: the command fails and says to run the migrations.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The database MUST hold every entity of the data model, and the session table of the system design, created by migrations.
- **FR-002**: The database MUST enforce: same-store links (action event to vehicle and user, activity event to user, import exception to sync run), the sync run count equation, one baseline per store, a unique sign-in name, and the allowed values of VIN flag, status, inventory type, exception reason and activity type. It MUST NOT require a unique VIN.
- **FR-003**: The database MUST refuse updates and deletes of action events and activity events (constitution II). Only the development reset empties them.
- **FR-004**: Seed files MUST be synthetic, declare it, and hold the same stores, accounts, rows and past events as the mock. A test MUST fail when they differ.
- **FR-005**: The loader MUST refuse unless every domain table is empty, with no override (BR-19).
- **FR-006**: The loader MUST classify rows with the existing domain rules and the configured policy, and store every received row as a vehicle or an import exception (BR-23 to BR-27).
- **FR-007**: The loader MUST write all data in one transaction (BR-16), with one sync run and one baseline per store, both stamped with the load time (BR-17, MR-02). The baseline MUST use the domain's aging and KPI functions (ADR-0011).
- **FR-008**: Passwords MUST be stored only as salted `scrypt` hashes (ADR-0012).
- **FR-009**: The reset MUST run only when the environment setting is exactly `development` (BR-22), and MUST be reachable only from the command line.
- **FR-010**: The policy configuration MUST be validated before use; an invalid one stops the command.
- **FR-011**: AC-10, 11, 12 and 33 MUST be covered by backend tests and leave the deferred and backend pending lists. A test outside the backend MUST NOT count for them.

### Key Entities

Store, user, vehicle, action event, sync run, import exception, baseline snapshot, activity event ([data model](../../docs/domain/data-model.md)); session (infrastructure).

## Success Criteria *(mandatory)*

- **SC-001**: One command loads all seed rows; stored vehicles plus import exceptions equal rows received, for every store.
- **SC-002**: 100% of attempted event updates and deletes are refused.
- **SC-003**: Load, reset, load succeeds with no manual step.
- **SC-004**: AC-10, 11, 12 and 33 pass against the database.

## Assumptions

- **A-01**: Seed dates are the fixed dates of the mock. Loaded with the real clock, days in stock grow with time. After 2026-12-15 the row that shows a future entry date is no longer in the future. Backend tests inject a fixed load time.
- **A-02**: Inventory files start with the column header; the header is not a received row.
- **A-03**: Triggers protect the two log tables only. Emptying a table (`TRUNCATE`) stays possible for the reset (ADR-0005); limiting database roles is outside the MVP.
- **A-04**: The commands read `.env` like the other API commands, so a developer's `APP_ENV=development` there counts as explicitly set.
- **A-05**: For AC-10, "last synced at shows T" is verified on the stored value now; the API and screen follow in Phases 10 and 12.
- **A-06**: Backend tests count only for the backend, except for AC-10, 11, 12 and 33, which have no frontend test. This closes a Phase 7 open finding.
- **A-07**: No new dependency.
- **A-08**: A seed file that is not UTF-8, or holds a zero byte, fails the load and names the file: such a row cannot be stored unchanged. A later DMS source (BR-L05) needs its own rule.
- **A-09**: Rows are judged, and the baseline is computed and dated, at the start of the load. "Last synced at" is read once the vehicles are written.

## Out of Scope

Sign-in, sessions in use, API routes (Phases 9–11); running the loader from Compose (Phase 12); repeated sync (BR-L05).
