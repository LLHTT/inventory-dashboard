# Feature Specification: Phase 5 Vehicle and Actions

**Feature Branch**: `phase-5-vehicle-and-actions`

**Created**: 2026-12-01

**Status**: Approved, 2026-12-01 (assumptions A-01 to A-11 accepted)

**Input**: User description: "Phase 5, vehicle and actions, from docs/frontend-plan.md §8: vehicle detail, action history, action form. Done when journeys J1, J2 and J4 pass (§6). Owner guidance: (1) the submit button is disabled while saving, so a double-click cannot log two events, and this is tested; (2) two managers acting on the same vehicle is allowed: both events are kept (AR-03) and the latest is current (AR-04), with no conflict warning; (3) no idempotency key in this phase: record it in docs/system-design.md as backend work (Idempotency-Key header, unique per user, same key and content returns the original event, same key with different content is rejected); (4) keep the mock sign-in: record in docs/system-design.md that the owner wants sign-in to stay mocked when the backend is built, and mark as unresolved whether the server still enforces sessions and store isolation, which constitution V requires and only an approved amendment can change."

The users of this feature are store managers using the demo, and the people and agents who build the product. Feature layout and tool choices are fixed by [`docs/system-design.md`](../../docs/system-design.md) §4 and §6 and [`docs/frontend-plan.md`](../../docs/frontend-plan.md) §3–7; UI by [`docs/design-system/`](../../docs/design-system/). Business rules (`BR-nn`, `AR-nn`) and acceptance criteria (`AC-nn`) are defined in [`docs/domain/`](../../docs/domain/). None of these are restated here.

All data comes from the mock. Every criterion verified here is **simulated**.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A manager opens a vehicle and reads its history (Priority: P1)

From the dashboard, a manager opens one vehicle and sees what is known about it, whether it is aging, its current action and everything tried before, then returns to the same view of the list.

**Why this priority**: Deciding on a vehicle starts with knowing its age and what was already tried. It is useful before any action can be logged.

**Independent Test**: Open seeded vehicles from the dashboard and by address, and compare each with the seed data.

**Acceptance Scenarios**:

1. **Given** a listed vehicle, **When** the manager chooses it in the table, **Then** its screen shows its identity, status, price, entry date, days in stock, aging start date, aging mark and current action (J1 step 5).
2. **Given** a vehicle whose entry date is the store's current date, **When** it is viewed, **Then** days in stock shows 0 and the aging start date is 91 days later (AC-02, simulated).
3. **Given** a vehicle at 100 days with an event from 200 days ago, **When** it is viewed, **Then** there is no current action and the event is in history labelled "Previous stay" (AC-08, simulated).
4. **Given** a listed vehicle that is not aging and has events, **When** it is viewed, **Then** every event shows its action, note, user and time (AC-27, simulated).
5. **Given** a past event whose action is now inactive, **When** the vehicle is viewed, **Then** the event shows its label (AC-29, simulated).
6. **Given** a filtered, later page of the dashboard, **When** the manager opens a vehicle and returns, **Then** the same filters and page are shown.
7. **Given** a manager of one store, **When** they open the address of the other store's vehicle, **Then** "Vehicle not found" is shown, exactly as for an address that matches nothing, and no data of that vehicle appears (AC-23, simulated; J2).
8. **Given** no session, **When** a vehicle address is opened, **Then** the sign-in screen is shown, no vehicle data is requested, and signing in returns to that vehicle (AC-22, simulated).

---

### User Story 2 - A manager logs an action on an aging vehicle (Priority: P2)

On an aging vehicle, the manager chooses an action, optionally writes a note, and saves it. It becomes the current action, earlier events stay, and the dashboard shows it.

**Why this priority**: Acting on aging stock is the purpose of the product. It needs the vehicle screen.

**Independent Test**: Log an action on an aging vehicle, then check the history, the current action and the dashboard row.

**Acceptance Scenarios**:

1. **Given** an aging vehicle with current action "Under Review", **When** the manager logs "Price Reduction Planned", **Then** history shows both events, the first unchanged, and the new one is current (AC-26, simulated; J1 step 6).
2. **Given** that change, **When** the manager returns to the dashboard, **Then** the row shows "Price Reduction Planned" without a page reload, and list order and KPIs are unchanged (AC-36, simulated; J1 step 7).
3. **Given** a vehicle with only a previous-stay event, **When** a new action is logged, **Then** it is current and the old event keeps its label (AC-08, simulated).
4. **Given** aging vehicles with a missing, an invalid and a duplicate VIN, **When** an action is logged on each, **Then** each is saved for that vehicle only, and the other vehicle with the duplicate VIN gains no event (AC-31, simulated).
5. **Given** an inactive action, **When** the form is shown, **Then** that action is not offered (AC-29, simulated).
6. **Given** a vehicle that is not aging, **When** it is viewed, **Then** no action form is offered and the screen says actions are for aging vehicles (AC-25, simulated; J4).
7. **Given** a save in progress, **When** the manager clicks the save button again or double-clicks it, **Then** the button is disabled and exactly one event is created.
8. **Given** a vehicle screen opened before another session logged an action on the same vehicle, **When** this manager logs an action, **Then** both events are kept, the latest is current, and no conflict warning is shown (AR-03, AR-04; simulated).

---

### User Story 3 - The screen is honest when something goes wrong (Priority: P3)

Waiting, failure and changes elsewhere are shown plainly, and a manager never loses typed text or believes an action was saved when it was not.

**Why this priority**: It protects trust and the append-only record once the screen and form exist.

**Independent Test**: Force delays and errors with the demo controls, retire an action, change the threshold and watch the screen.

**Acceptance Scenarios**:

1. **Given** a slow or failed read of the vehicle, **When** the screen waits or fails, **Then** it shows loading, or an error with "Try again", and no vehicle values.
2. **Given** no action chosen, or a note over the length limit, **When** save is pressed, **Then** the control shows why, nothing is sent and the typed note is kept.
3. **Given** a refused or failed save, **When** the answer arrives, **Then** an error says what happened, the chosen action and note are kept, nothing is retried on its own, and the history is read again.
4. **Given** the answer to a save is lost, **When** the error is shown, **Then** it says to check the history before trying again.
5. **Given** the vehicle stopped being aging, or the chosen action was retired, after the screen was opened, **When** save is pressed, **Then** the manager is told, and the form or the offered actions update.
6. **Given** an open vehicle screen with typed text, **When** the data is read again, including a failed read followed by retry, **Then** the choice and note are still there.

### Edge Cases

- A vehicle lacks a make, model, year, type, VIN, stock number, price, entry date or day count: each shows "no value", never zero or a guess. A missing stock number still leaves the vehicle reachable from the table.
- A sold vehicle opened by its address: see A-03.
- An unrecognised status: status shows "no value" and the received status is shown.
- A vehicle with no events: history says there are none.
- A note that is empty or only spaces: the event has no note. A note with several lines keeps them.
- The same action as the current one is logged again: a new event is created (AR-03).
- The manager leaves the screen while a save is in progress: the save completes, the dashboard still updates, and on return the button stays disabled until the save has ended.
- The session ends during a save: the sign-in screen is shown, returning to the vehicle afterwards. Nothing is claimed to have been saved.
- The configuration cannot be loaded: no price is shown unformatted and no form is offered; an error with retry is shown.
- A malformed vehicle address: "Vehicle not found". An address below a vehicle, such as `/vehicles/x/y`: "Page not found".
- A narrow screen: content stacks, the history scrolls inside its own region and the page does not scroll sideways.

## Requirements *(mandatory)*

### Functional Requirements

**Navigation and access**

- **FR-001**: The app MUST serve one screen per vehicle at `/vehicles/:id`, with reload, back and forward working. It MUST require a session, checked before any vehicle data is requested or shown.
- **FR-002**: Every row of the inventory table MUST link to its vehicle's screen with a link that has an understandable name, including when the stock number is missing.
- **FR-003**: The vehicle screen MUST offer a way back to the dashboard that restores the filters and page the manager came from, or the unfiltered dashboard when they did not come from it.
- **FR-004**: A vehicle that does not exist and a vehicle of another store MUST give the same "Vehicle not found" view with a way to the dashboard.

**Vehicle detail**

- **FR-005**: The screen MUST show the store name, sign-out, stock number, VIN with its mark when missing, invalid or duplicate, make, model, model year, inventory type, status, received status, list price, entry date, days in stock, aging start date, aging badge and current action.
- **FR-006**: The app MUST NOT compute aging, days in stock, aging start date, current action, "previous stay" or whether an action can be logged. It MUST only format and show what it receives. Dates without a time MUST show the same calendar date in every browser time zone; money uses the configured currency and format (BR-37).

**History**

- **FR-007**: Except for a sold vehicle (A-03), history MUST list every event received, newest first, with action label, note, user name, and date and time in the store's time zone with the zone named. Previous-stay events MUST be labelled "Previous stay" in words. History MUST offer no edit or delete.

**Action form**

- **FR-008**: The form MUST be offered only when the vehicle is received as able to take an action.
- **FR-009**: The form MUST offer the configured active actions, with none chosen beforehand, show the definition of the chosen one, and take an optional note up to the contracted length. No action has extra fields (AR-09).
- **FR-010**: A missing choice or an over-long note MUST be explained on its control, and nothing sent. The note MUST NOT be shortened silently.
- **FR-011**: From the moment of submission until the save ends, the submit button MUST be disabled, and one submission MUST send at most one request, however fast or often it is pressed. This also holds after leaving the screen and returning.
- **FR-012**: After a successful save the app MUST confirm it, clear the form, show the new event and current action, and have the app layer refresh the inventory data (`onActionLogged`).
- **FR-013**: After a failed save the app MUST keep the entry, say what happened in plain words, read the vehicle again, and never retry on its own. When it cannot know whether the event was saved, it MUST say so and ask the manager to check the history.
- **FR-014**: The app MUST NOT detect or warn about actions logged by others. Every accepted save adds an event (AR-03), and the screen shows the current action it receives (AR-04).

**States and freshness**

- **FR-015**: The vehicle data, history and form come from one view, which MUST have a loading state and an error state with retry; history MUST have an empty state, as the design-system patterns define.
- **FR-016**: The screen MUST read the vehicle again on window focus and every 60 seconds while visible, never label it live, never keep old values after a failed read, and keep what the manager typed.

**Structure**

- **FR-017**: The vehicle screen MUST be a separate `vehicle` feature with one public entry and its own query keys. It and the inventory feature MUST NOT import each other; the app layer connects them (constitution XII).
- **FR-018**: All UI MUST follow the design system. A new component, expected only for the link of FR-002, MUST come with its documentation, gallery entry and tests (DS-12).
- **FR-019**: The new screen MUST be usable by keyboard alone, with visible focus, labelled controls, announced save results and no WCAG 2.2 A or AA violations detected. Focus MUST NOT be lost when the form is cleared, disabled or removed.

**Recorded decisions**

- **FR-020**: `docs/system-design.md` MUST record as backend work, not built now: an `Idempotency-Key` header on logging an action, unique per user; the same key with the same content returns the original event; the same key with different content is rejected.
- **FR-021**: `docs/system-design.md` MUST record that the owner wants sign-in to stay mocked when the backend is built, and mark as **unresolved** whether that server still enforces sessions and store isolation. It MUST state that constitution V requires both and that changing this needs an approved amendment. This phase changes neither the constitution nor the sign-in.

**Verification**

- **FR-022**: Journeys MUST cover J1 steps 1–8 in one run, J2 and J4, on the production build.
- **FR-023**: Tests MUST show that a double-click and repeated presses during a slow save create exactly one event, and that two actions from different places on one vehicle leave both events with the latest current and no warning.
- **FR-024**: AC-02, 08, 26, 27, 29, 31 and 36 MUST be covered by tests named with their ID, labelled simulated, and removed from the pending list, which MUST then be empty.
- **FR-025**: The vehicle screen MUST be in the screen list that tests use to prove it requires a session, and a test MUST show it gives no data of the other store.
- **FR-026**: Approved images that change because of the vehicle link (dashboard and gallery at both widths) MUST be rewritten and listed in the pull request. No new approved images are added.
- **FR-027**: Every check in the Check Inventory MUST fail on its deliberate violation, and existing checks MUST keep rejecting theirs.
- **FR-028**: The documents this phase makes wrong (system design, design-system documents, `CLAUDE.md`, mock README) MUST be updated.

### Check Inventory

Numbering continues from Phase 4.

| ID | Check | Deliberate violation |
|---|---|---|
| C-43 | One save per submission | A form that does not guard or disable while saving |
| C-44 | Accessibility and keyboard use of the vehicle screen | An accessibility defect and a control that Tab cannot reach |
| C-45 | Journeys J2 and J4 on the production build | Another store's vehicle shown; a form offered on a non-aging vehicle |
| C-18 | Acceptance coverage (adapted) | Unchanged violations, rewritten so they no longer need a criterion on the real pending list, which becomes empty |

### Key Entities

- **Vehicle detail**: one vehicle's received attributes, derived aging, current action, history and whether an action can be logged.
- **Action event**: one logged action: label, optional note, user, time and previous-stay mark. Never changed or removed.
- **Action choice**: an active configured action with its label and definition.
- **Draft**: the chosen action and note not yet saved; it exists only on the open screen.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From the dashboard, a first-time demo user logs an action on an aging vehicle in under one minute and sees it on the list.
- **SC-002**: 100% of the seven listed acceptance criteria and journeys J1, J2 and J4 pass, and no criterion is left pending.
- **SC-003**: In every double-click and repeated-press test, one submission creates exactly one event.
- **SC-004**: Zero cases in the tests where a failed save is shown as saved, typed text is lost on a failed save or a refresh, or another store's data is shown.
- **SC-005**: Zero WCAG 2.2 A or AA violations detected on the vehicle screen, and every control reachable by keyboard.
- **SC-006**: All checks pass on the final revision, a pull request gets its full result within 10 minutes, and every deliberate violation is rejected.

## Assumptions

Each is a choice made here for the owner to confirm. None adds a business rule.

- **A-01**: The stock number cell is the link to the vehicle. When it is missing, the link reads "No stock number". This needs one new design-system component, a text link, so the dashboard and gallery approved images change.
- **A-02**: The screen shows no data-quality code list. It shows the VIN mark and "no value", and the dashboard panel stays the list of exceptions. The panel does not link to vehicles.
- **A-03**: A sold vehicle opened by its address shows its details, says it is sold, and shows neither history nor form, because UI access to sold history is [LATER] (BR-L14). No link leads there. The data still arrives from the mock and stays stored.
- **A-04**: Saving asks for no confirmation. A mistake is corrected by logging a new event (constitution II).
- **A-05**: While saving, the action choice and note are disabled together with the button.
- **A-06**: Leaving the screen discards an unsaved choice and note without a warning.
- **A-07**: The vehicle screen shows no "last synced at" or synthetic data badge, since its data does not carry them; the dashboard shows both (BR-17, BR-20). No contract changes.
- **A-08**: The title is "Vehicle" with the stock number when there is one. The store name is in the header.
- **A-09**: The note's limit and the number of characters used are shown beside the note.
- **A-10**: Each store has one seeded manager (BR-42) and the mock holds one session per browser, so guidance 2 is verified with an action logged outside the open screen, as from another tab.
- **A-11**: Without an idempotency key, a manager who retries after a lost answer can create a second event. This is accepted in this phase and covered by FR-013.
- Release work (Phase 6), AC-10, 11, 12 and 33, a real backend and [LATER] items are out of scope.

## Constitution Compliance

| Principle | How this spec complies |
|---|---|
| Delivery Scope, IX | Frontend only, against the mock and shared contracts; criteria labelled simulated |
| I, III | Dates and aging are shown as received; missing values stay missing (FR-005, FR-006) |
| II | Saving adds an event; nothing edits or deletes one (FR-007, FR-012, FR-014) |
| IV | Received status and VIN marks stay visible; sold history stays stored (A-02, A-03) |
| V, XI | Screen requires a session; other-store vehicle is not found, and tested (FR-001, FR-004, FR-025). Whether a later server may drop this is recorded as unresolved, not changed (FR-021) |
| VI | Actions, definitions and formats come from configuration (FR-006, FR-009) |
| VII | The seven remaining criteria gain tests; AC-10, 11, 12 and 33 stay deferred |
| VIII | Only [MVP] items; no idempotency key, conflict handling or sold-history UI |
| X | The app computes no business rule (FR-006) |
| XII | Separate `vehicle` feature, connected through `onActionLogged` (FR-017) |
| XIV | Design system followed; no check weakened (FR-018, FR-027) |
| XIII | Not touched: no backend code |
