# Tasks: Phase 6 Release

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [contracts/readme.md](contracts/readme.md), [quickstart.md](quickstart.md)

**Tests**: no automated test is added (spec A-04). Each story is verified by hand.

All README tasks edit one file, so they run in order. No setup or foundational task is needed.

## Phase 1: User Story 1 - Run the demo from a clean clone (P1)

**Independent test**: [quickstart.md](quickstart.md) steps 1–3 and 9.

- [X] T001 [US1] Create `README.md` with the title and summary (FR-001), prerequisites (FR-002; research R2, R3; spec A-05), the two commands and the address (FR-003; spec edge cases on the port, network addresses and blocked service workers), and the demo accounts (FR-004), in the order of `contracts/readme.md`

## Phase 2: User Story 2 - Know what the demo does not prove (P1)

**Independent test**: [quickstart.md](quickstart.md) steps 4–8.

- [X] T002 [US2] In `README.md`, add the mocked data statement before the run instructions (FR-005), and "What to expect" (FR-006, FR-007; research R4; reset control)
- [X] T003 [US2] In `README.md`, add the test status: simulated results, AC-10, 11, 12 and 33 deferred and untested (FR-008)

## Phase 3: User Story 3 - Check the work and find the detail (P2)

**Independent test**: every listed command succeeds and every link resolves.

- [X] T004 [US3] In `README.md`, add the check commands with the one-time browser install and which need Docker, and links to the documents without restating them (FR-009)

## Phase 4: Documents and verification

- [X] T005 [P] Update `docs/frontend-plan.md` §8: Phase 6 delivers the README; no static deployment (FR-011)
- [ ] T006 Commit, then run every step of `specs/006-phase-6-release-frontend/quickstart.md` from a clean clone with an empty package store, following only `README.md`; fix any mismatch (FR-010, SC-001, SC-002)
- [ ] T007 Run each command listed in `README.md` and resolve each of its links; confirm `quality/ac-pending.json` is empty and the branch changes no code, dependency or check (SC-003, SC-005, FR-012)

## Dependencies

T001 → T002 → T003 → T004 → T006 → T007. T005 can run at any time.

## Implementation strategy

T001 alone meets the phase's "Done when". T002 and T003 are also required before release (constitution, Delivery Scope).
