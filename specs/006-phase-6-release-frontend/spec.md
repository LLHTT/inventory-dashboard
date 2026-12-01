# Feature Specification: Phase 6 Release

**Feature Branch**: `phase-6-release-frontend`

**Created**: 2026-12-01

**Status**: Approved, 2026-12-01 (assumptions A-01 to A-06 accepted)

**Input**: User description: "Phase 6, release, from docs/frontend-plan.md §8: README; optional static deployment. Done when a clean clone installs and runs with two commands. Owner guidance: (1) README: a clean clone installs and runs with two commands; state prerequisites and demo accounts; (2) README: say that data is mocked with no security or integrity guarantee, a refresh shows only changes made in the same browser, and logged actions are dated from 27 November 2026, 1:00 PM EST; (3) no static deployment."

The users of this feature are people who receive the repository and want to run and judge the demo. The statements the README must make come from [`docs/frontend-plan.md`](../../docs/frontend-plan.md) §1 and §5; demo accounts and data behaviour from the [mock README](../../packages/mock-api/README.md). Neither is redesigned here.

All data comes from the mock. Everything observed in the running app is **simulated**.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A newcomer runs the demo from a clean clone (Priority: P1)

Someone who has never seen the project clones it, reads the README, meets the prerequisites, runs two commands, and signs in.

**Why this priority**: It is the phase's "Done when" condition. A delivery nobody can run shows nothing.

**Independent Test**: In an empty directory, clone the repository, follow only the README, and reach the dashboard.

**Acceptance Scenarios**:

1. **Given** a clean clone and the stated prerequisites, **When** the reader runs the install command and then the start command, **Then** the app is served at the address the README names, with no other command, file edit or setting.
2. **Given** the running app, **When** the reader signs in with a demo account from the README, **Then** that account's store dashboard is shown (simulated).
3. **Given** a machine with an unsupported Node version, **When** the install command runs, **Then** it stops with a version error, and the README says which version to use.

---

### User Story 2 - A reader knows what the demo does not prove (Priority: P1)

Before judging the demo, the reader learns that it is a mock, what that means for security, data and time, and which criteria were not tested.

**Why this priority**: The constitution forbids presenting the mock as a guarantee of security or data integrity.

**Independent Test**: Read the README without running anything, and check each statement against the running app.

**Acceptance Scenarios**:

1. **Given** the README, **When** it is read from the top, **Then** it says before the run instructions that all data is mocked and synthetic, with no security or data integrity guarantee.
2. **Given** a logged action, **When** the page is refreshed in the same browser, **Then** the action is still shown; the README says that a refresh shows only changes made in that browser (simulated).
3. **Given** the first action logged on unchanged seed data, **When** it appears in history for Northside Motors, **Then** it is dated 27 November 2026, 1:00 PM EST, as the README says; the README also says that later actions are dated after it and that Harbor Auto shows the same moment in its own time zone (simulated).
4. **Given** the README, **When** the reader looks for test status, **Then** it says that results against the mock are simulated and that AC-10, 11, 12 and 33 are deferred and untested.

---

### User Story 3 - A reader checks the work and finds the detail (Priority: P2)

The reader runs the checks and finds the documents behind the delivery.

**Why this priority**: Useful for judging quality, but not needed to run the demo.

**Independent Test**: Run each command the README lists and open each link.

**Acceptance Scenarios**:

1. **Given** a running install, **When** the reader runs a listed check command after any one-time setup the README names for it, **Then** it passes.
2. **Given** the README, **When** the reader follows any link, **Then** it opens an existing file in the repository.

### Edge Cases

- The package manager is not installed, or is a different version: the README says how to get the right one.
- The start command's usual port is taken: the app is served on another port, and the README tells the reader to open the printed address.
- The app is opened through a network address over plain HTTP, or in a browser mode that blocks background workers: the mock cannot start. The README says to open the printed local address in a normal window.
- The reader wants the seeded data back: the README names the reset control.
- Docker is absent: running the demo and all checks except the visual and violation checks still works.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The repository MUST have a README at its root, saying in a few lines what the project is and that this delivery is the frontend only.
- **FR-002**: The README MUST list the prerequisites for installing and running: version control, the supported Node version range, the package manager and how to get it, and network access for the install.
- **FR-003**: The README MUST give exactly two commands that take a clean clone to the running app, and the address to open.
- **FR-004**: The README MUST list both demo accounts with sign-in name, password and store, and say that the password protects nothing.
- **FR-005**: The README MUST say that data is mocked and synthetic with no security or data integrity guarantee.
- **FR-006**: The README MUST say that logged actions are kept in the browser and that a refresh shows only changes made in the same browser.
- **FR-007**: The README MUST say that logged actions are dated from 27 November 2026, 1:00 PM EST (shown as 10:00 AM PST for Harbor Auto), that later actions are dated after the latest one, and that days in stock do not advance.
- **FR-008**: The README MUST say that results against the mock are simulated and name the deferred criteria AC-10, 11, 12 and 33.
- **FR-009**: The README MUST list the check commands with their extra setup, and link to the plan, system design, domain documents and mock README without restating them.
- **FR-010**: Every command, version, account and date in the README MUST match the repository's behaviour, verified from a clean clone and recorded as evidence.
- **FR-011**: Documents made inaccurate by this phase MUST be updated, including the delivery plan's mention of an optional static deployment.
- **FR-012**: This phase MUST NOT change app behaviour, add a dependency or change a check.

### Out of scope

- Static or any other deployment (owner's decision).
- The findings left open after Phase 5, and any new feature.
- A production or backend run (designed only).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A clean clone reaches the sign-in screen after exactly 2 commands, with prerequisites met.
- **SC-002**: Both demo accounts sign in on that clean clone.
- **SC-003**: All 100% of the README's commands run successfully and all of its links resolve.
- **SC-004**: A reader finds the prerequisites, both commands, the accounts and the mock limits in one file, without opening another.
- **SC-005**: No acceptance criterion is pending; 4 remain deferred.

## Assumptions

- **A-01**: "Two commands" means install and start. Cloning, installing the prerequisites and selecting the Node version are not counted.
- **A-02**: The start command runs the development server. Building the production app is not needed to run the demo.
- **A-03**: The root README repeats the demo accounts, as the owner asked; demo controls and data detail stay in the mock README.
- **A-04**: The clean-clone run is verified by hand and recorded in the evidence. No new automated check or CI job is added; CI already installs from a clean checkout and tests the production build.
- **A-05**: The clean-clone run is verified on macOS only. Linux is covered by CI for install, build and tests, not for the start command. Windows is not verified, and the README says which systems were verified.
- **A-06**: The README is written in English for a technical reader who does not know the project.
