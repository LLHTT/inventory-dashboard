# Feature Specification: Phase 4 Sign-in and Dashboard

**Feature Branch**: `phase-4-sign-in-dashboard`

**Created**: 2026-12-01

**Status**: Approved, 2026-12-01 (assumptions A-01 to A-14 accepted)

**Input**: User description: "Phase 4 (sign-in and dashboard) from docs/frontend-plan.md §8, with plan §3, §4, §6 and §7. Build the first real screens against the existing mock, following docs/system-design.md §6, docs/design-system/ and constitution XII. Add routing with /login, / (dashboard) and the existing /design-system; the dashboard replaces the placeholder screen and the checks that use that screen move to the new screens. Sign-in and sign-out with protected routes, return to the requested address, and the anti-forgery token held in memory only. Dashboard with header, KPI tiles, make, model and days filters kept with the page number in the URL, inventory table, and data quality panel. Currency and display formats come from configuration. Every data region has loading, empty and error states. Refetch on window focus and every 60 seconds, never labelled live (BR-17). Features auth, inventory and data-quality, composed only by app/. Remove from quality/ac-pending.json AC-01, 04, 06, 13, 16, 18, 19, 20, 21 and 35, labelled simulated; AC-02, 08, 26, 27, 29, 31 and 36 stay pending. Add E2E journey J3 and J1 steps 1–4 and 8, accessibility and keyboard tests for each new screen, and approved visual images for the dashboard. Out of scope: vehicle detail screen, links to it, action form and history, release work, the real backend, AC-10, 11, 12 and 33, and [LATER] items."

The users of this feature are store managers using the demo, and the people and agents who build the product. Feature layout and tool choices are fixed by [`docs/system-design.md`](../../docs/system-design.md) §6 and [`docs/frontend-plan.md`](../../docs/frontend-plan.md) §3–7; UI by [`docs/design-system/`](../../docs/design-system/). Business rules (`BR-nn`, `AR-nn`) and acceptance criteria (`AC-nn`) are defined in [`docs/domain/`](../../docs/domain/). None of these are restated here.

All data comes from the mock. Every criterion verified here is **simulated**.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A manager signs in and out (Priority: P1)

A manager signs in with a seeded account, reaches the screen they asked for, and signs out. Without a session, no store data is shown.

**Why this priority**: Every other screen needs a signed-in manager.

**Independent Test**: Open the dashboard address without a session, sign in, reload, sign out and try to return.

**Acceptance Scenarios**:

1. **Given** no session, **When** a protected address is opened, **Then** the sign-in screen is shown and no store data appears (AC-22, simulated).
2. **Given** a protected address with filters was opened without a session, **When** sign-in succeeds, **Then** that same address is shown.
3. **Given** wrong credentials, **When** sign-in is attempted, **Then** one message is shown that does not say which part was wrong; after too many attempts, the message says to wait.
4. **Given** a signed-in manager, **When** the page is reloaded, **Then** they stay signed in and can still sign out.
5. **Given** a signed-in manager, **When** they sign out, **Then** the sign-in screen is shown, and going back or opening the dashboard shows no data (AC-22, simulated; J1 step 8).
6. **Given** a session that has ended, **When** the next request is made, **Then** all held data is discarded and the sign-in screen is shown, returning to the same address afterwards.
7. **Given** manager A has signed out, **When** manager B signs in on the same browser, **Then** nothing of store A is shown at any moment.
8. **Given** two open tabs, **When** one signs out or signs in as another manager, **Then** the other discards its data and shows only what the current session may see.
9. **Given** a return address that points outside the app, **When** sign-in succeeds, **Then** the dashboard is shown instead.

---

### User Story 2 - A manager sees aging stock first (Priority: P2)

The dashboard names the store, says when the data was last synced and that it is synthetic, and lists the store's unsold vehicles with aging ones first and clearly marked.

**Why this priority**: Seeing aging vehicles is the reason the product exists.

**Independent Test**: Sign in as a seeded manager and compare the header and table with the seed data.

**Acceptance Scenarios**:

1. **Given** vehicles at 91 and 10 days, the first being the oldest, **When** the dashboard opens, **Then** the 91-day vehicle is marked aging and listed first (AC-01, simulated).
2. **Given** a vehicle at 90 days, **When** the dashboard is shown, **Then** it has no aging mark (AC-04, simulated).
3. **Given** one vehicle for each source status at 100 days, **When** the dashboard is shown, **Then** available, in reconditioning and on hold are aging, in transit is listed but not aging, and the three sold statuses are not listed (AC-06, simulated).
4. **Given** the four vehicles of AC-35, **When** the dashboard opens, **Then** each row shows the current action label or no value exactly as AC-35 states, including a label whose code is inactive (AC-35, simulated).
5. **Given** a configured currency and display format, **When** prices and KPIs are shown, **Then** they use that configuration (AC-21, simulated).
6. **Given** more vehicles than one page, **When** the manager moves between pages, **Then** each page shows its rows in the received order, with the current page and the total shown.

---

### User Story 3 - A manager filters the list and reads the KPIs (Priority: P3)

Four KPI tiles summarise the filtered vehicles. Filtering by make, model and days in stock changes rows and KPIs together, and the view can be reloaded, shared or gone back to.

**Why this priority**: It turns the list into answers. It needs the dashboard and table.

**Independent Test**: Apply filters, compare rows and KPIs, reload, go back, and reset.

**Acceptance Scenarios**:

1. **Given** the five vehicles of AC-19, **When** KPIs are shown, **Then** they read as AC-19 states, with the count lacking a price on the value tile and the data-quality count beside "% of lot aging" (AC-19, simulated).
2. **Given** vehicles of several makes, models and ages, **When** one make, one model and a days range are chosen, **Then** only matching rows are shown, KPIs reflect only those rows, and the address holds the filters (AC-18, simulated).
3. **Given** filters matching nothing, **When** the dashboard updates, **Then** counts show 0, percent and average show no value, and the table says nothing matches (AC-20, simulated).
4. **Given** applied filters and a later page, **When** the page is reloaded, **Then** the same filters, page, rows and KPIs are shown.
5. **Given** two successive filter changes, **When** the manager goes back, **Then** the previous filters and results return and the controls match them.
6. **Given** a later page, **When** a filter changes or is reset, **Then** the first page is shown.
7. **Given** a days entry that is not a whole number, or a minimum above the maximum, **When** it is entered or arrives in the address, **Then** the control shows why, and no results are shown as if the filter had applied.

---

### User Story 4 - A manager sees data-quality problems (Priority: P4)

A panel lists every vehicle with a data-quality problem and every row that could not be imported, so that nothing is silently missing.

**Why this priority**: It explains why counts differ from what the manager expects. It stands apart from the list and KPIs.

**Independent Test**: Open the dashboard and match the panel against the seed rows.

**Acceptance Scenarios**:

1. **Given** one record for each data-quality code, **When** the panel is shown, **Then** each record appears with its code or codes, and VIN problems match the VIN mark in the table (AC-13, simulated; J3).
2. **Given** import exceptions, **When** the panel is shown, **Then** each appears with its reason and received row (J3).
3. **Given** a vehicle without an entry date, **When** the dashboard is shown, **Then** it is in the panel and not in the aging count (AC-16, simulated).
4. **Given** active filters, **When** the panel is shown, **Then** it still lists every exception of the store.

---

### User Story 5 - The dashboard is honest about waiting, failure and freshness (Priority: P5)

Each part of the dashboard says when it is loading, empty or failed, offers a retry, and refreshes itself without claiming to be live.

**Why this priority**: It protects trust once the content exists.

**Independent Test**: Force delays and errors with the demo controls and watch each region; change data in another tab and wait or return focus.

**Acceptance Scenarios**:

1. **Given** a slow response, **When** a region waits, **Then** it shows loading and no figures or rows.
2. **Given** a failed request, **When** the region is shown, **Then** it shows an error with "Try again", other regions keep working, and retry loads the data.
3. **Given** a failed refresh of data already shown, **When** it fails, **Then** the region shows the error instead of the old data.
4. **Given** an open dashboard, **When** 60 seconds pass or the window regains focus, **Then** the data is read again without clearing the screen, filters, page or typed entries.
5. **Given** any dashboard state, **When** it is read, **Then** nothing calls the data live or real-time.

### Edge Cases

- A vehicle lacks a make, model, VIN, stock number, price or day count: the cell shows "no value", never zero or a guess.
- A listed vehicle has an unrecognised status: it is not listed (BR-28) and appears in the panel.
- The address holds a make or model that no listed vehicle has: it stays visible as selected and the results are empty.
- The address holds a page past the last one: the table says the page is empty and offers the first page.
- The address holds a page that is not a positive whole number, or unknown parameters: the first page is shown and unknown parameters are ignored.
- The format configuration cannot be loaded: no money or number is shown unformatted; the regions that need it show an error with retry.
- Sign-out fails for a reason other than a missing session: the manager stays signed in and is told.
- The session check fails for a reason other than a missing session: an error with retry is shown, not the sign-in screen and not data.
- An unknown address: a "page not found" view with a way to the dashboard.
- A narrow screen: tiles and filters stack, wide tables scroll inside their own region, and the page does not scroll sideways.

## Requirements *(mandatory)*

### Functional Requirements

**Access**

- **FR-001**: The app MUST serve `/login`, `/` and `/design-system`, with browser back, forward and reload working, and a "page not found" view for any other address.
- **FR-002**: Every screen except sign-in and the gallery MUST require a session, checked before any store data is requested or shown.
- **FR-003**: Sign-in MUST take a sign-in name and password, require both, and show distinct messages for refused credentials, too many attempts and other failures.
- **FR-004**: After sign-in the app MUST show the address first asked for, only when it is an address of this app, else the dashboard. A signed-in manager opening `/login` MUST be sent to the dashboard.
- **FR-005**: Any "unauthenticated" answer MUST discard all held store data and show sign-in with the current address to return to.
- **FR-006**: Sign-out MUST end the session, discard all held data and show sign-in. A sign-in or sign-out in another tab of the same browser MUST also discard all held data, so that one manager's header is never shown with another store's data.
- **FR-007**: The anti-forgery token MUST be held in memory only: never in the address, browser storage or a cookie the app writes.

**Dashboard**

- **FR-008**: The header MUST show the store name, "last synced at" as a date and time in the store's time zone, a "Synthetic data" badge when the data is marked synthetic, and sign-out (BR-17, BR-20). A value that is not yet known MUST not be shown or guessed.
- **FR-009**: Four tiles MUST show aging count, aging value, average days in stock and "% of lot aging". The value tile MUST note how many aging vehicles lack a price (BR-34); the percent tile MUST note the data-quality count (BR-38). A figure with no value MUST show "no value" (BR-36).
- **FR-010**: The filters MUST be make, model, minimum days and maximum days, with one reset. Make and model choices MUST come from the store's listed vehicles. Changes MUST apply without a submit button.
- **FR-011**: Filters and page MUST be held in the address, so that reload, sharing and back restore the same view; the controls MUST always match the address. A filter change MUST return to page 1.
- **FR-012**: The table MUST show stock number, VIN with its mark when missing, invalid or duplicate, make, model, status, days in stock, price, aging badge and current action, in the received order, with no sort controls (BR-29, BR-30, AR-11).
- **FR-013**: Pagination MUST offer previous and next, show the current page, page count and total, and disable what is unavailable.
- **FR-014**: No row MUST link to a vehicle screen or offer an action.
- **FR-015**: The data-quality panel MUST list every vehicle with codes (identified by stock number, VIN, make and model, with the received row when both stock number and VIN are missing) and every import exception with reason and received row (BR-25). It MUST NOT depend on the filters.
- **FR-016**: The app MUST NOT compute aging, days in stock, KPIs, order or current action. It MUST only format and show what it receives, using the configured currency and display format (BR-37).

**States and freshness**

- **FR-017**: The KPI tiles, filters, table, panel, sign-in submission and session check MUST each show loading and error states, and an empty state where "no records" can happen, as the design-system patterns define. Errors MUST offer retry where retrying can help.
- **FR-018**: A region MUST NOT show data of a different filter or page than the address, nor keep old data after a failed refresh.
- **FR-019**: Dashboard data MUST be read again on window focus and every 60 seconds while the page is visible, and MUST never be labelled live (BR-17).

**Structure**

- **FR-020**: Sign-in, inventory and data quality MUST be separate features, each with one public entry and its own query keys, combined only by the app layer (constitution XII).
- **FR-021**: All UI MUST follow the design system, using its existing components. A change to a component or token MUST keep its documentation, gallery and tests complete (DS-12).
- **FR-022**: Every new screen MUST be usable by keyboard alone, with visible focus, labelled controls and no WCAG 2.2 A or AA violations detected.

**Verification**

- **FR-023**: The placeholder screen MUST be removed. Each check that used it MUST move to a new screen or an equivalent target without becoming weaker, including loading, error, contract mismatch and network failure behaviour, self-served fonts and no calls to other hosts, demo controls, and the Phase 1 and 2 violations.
- **FR-024**: Journeys MUST cover J1 steps 1–4 and 8 and J3 on the production build.
- **FR-025**: Approved images MUST cover the dashboard at 768px and 1280px, replacing the placeholder images.
- **FR-026**: Every protected screen MUST be listed in one place that a test uses to prove each requires a session and shows no other store's data. A protected screen outside the list MUST fail a test.
- **FR-027**: AC-01, 04, 06, 13, 16, 18, 19, 20, 21 and 35 MUST be covered by tests named with their ID and labelled simulated, and removed from the pending list. AC-02, 08, 26, 27, 29, 31 and 36 MUST stay pending.
- **FR-028**: Every check in the Check Inventory MUST fail on its deliberate violation, and existing checks MUST keep rejecting theirs.
- **FR-029**: The documents this phase makes wrong (system design, plan, design-system patterns, `CLAUDE.md`, mock README) MUST be updated.

### Check Inventory

Numbering continues from Phase 3.

| ID | Check | Deliberate violation |
|---|---|---|
| C-39 | Every protected screen requires a session | A protected screen added without the guard or outside the list |
| C-40 | Accessibility of the new screens | An accessibility defect on the sign-in screen and on the dashboard |
| C-41 | Keyboard use of the new screens | A dashboard control that Tab cannot reach |
| C-42 | Journeys on the production build | A broken sign-out, and a data-quality panel missing an entry |
| C-32 | Visual comparison (moved) | A visible change to a token fails the dashboard images |

### Key Entities

- **Session**: the signed-in manager and their store, as the app is told; ends by sign-out or expiry.
- **Dashboard view**: the filters and page held in the address.
- **Inventory page**: the listed vehicles of one view, their total, the KPIs of the filtered set, the last synced time and the synthetic mark.
- **Data-quality list**: vehicles with exception codes and import exceptions of the store.
- **Display configuration**: currency and format used for money, numbers and dates.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time user of the demo, given an account, sees the oldest aging vehicle of their store within 30 seconds of opening the app.
- **SC-002**: 100% of the ten listed acceptance criteria, J3 and J1 steps 1–4 and 8 pass.
- **SC-003**: Zero cases in the tests where data of another store, of a signed-out session or of a different filter is shown.
- **SC-004**: 100% of data regions show loading and error states when forced, and every error that can be retried recovers by retry.
- **SC-005**: Zero WCAG 2.2 A or AA violations detected on the sign-in screen and dashboard, and every control reachable by keyboard.
- **SC-006**: All checks pass on the unchanged repository in 3 consecutive runs, a pull request gets its full result within 10 minutes, and every deliberate violation is rejected.

## Assumptions

Each is a choice made here for the owner to confirm. None adds a business rule.

- **A-01**: The data-quality panel sits below the table at full width, not beside it as the low-fidelity layout shows, because the table has nine columns.
- **A-02**: Filters apply as soon as a choice is made; day entries apply after a short pause in typing. Each applied change is one step in browser history.
- **A-03**: While a days entry is invalid, the tiles and table ask for it to be corrected instead of showing results.
- **A-04**: The model list is not narrowed by the chosen make.
- **A-05**: The panel names each code and import reason in plain words and also shows the code itself. The wording describes the BR-23 condition and adds no rule.
- **A-06**: The panel shows all entries at once; the demo data is small and the route returns them unpaged.
- **A-07**: Average days and percent show at most one decimal place; money uses the currency's usual decimals. Values are formatted, never recalculated.
- **A-08**: "Last synced at" uses the store's time zone and shows its name.
- **A-09**: Refreshing while the dashboard is visible counts as activity, so an open, visible dashboard does not reach the idle limit. A hidden one does not refresh.
- **A-10**: A failed background refresh replaces the data with the error state, following the "never show stale data" pattern.
- **A-11**: The sign-in screen does not display demo passwords; the mock README does. Release work (Phase 6) decides what a visitor is told.
- **A-12**: The existing nine components are enough. No component or token is added or changed unless planning shows a need.
- **A-13**: The health route stays in the contracts and mock; only its screen is removed.
- **A-14**: AC-22 was already covered in Phase 3; the screen tests here add to it.
- The routing library named in system design §6 may be added.
- Vehicle detail (J1 steps 5–7, J2, J4), actions, and AC-02, 08, 26, 27, 29, 31 and 36 belong to Phase 5.

## Constitution Compliance

| Principle | How this spec complies |
|---|---|
| Delivery Scope, IX | Frontend only, against the mock and shared contracts; criteria labelled simulated |
| III | Missing values show as "no value"; nothing is defaulted (edge cases, FR-009) |
| IV | The panel lists every exception, unfiltered (FR-015) |
| V, XI | Screens require a session; data is discarded on sign-out and expiry; screen isolation is tested (FR-002, 005, 006, 026) |
| VI | Threshold, actions, currency and formats are never literals in the app (FR-016) |
| VII | Ten criteria gain tests; AC-10, 11, 12 and 33 stay deferred |
| VIII | Only [MVP] items of Phase 4; no vehicle screen |
| X | The app computes no business rule (FR-016) |
| XII | Three features with public entries and own query keys (FR-020) |
| XIV | Design system followed; no check weakened (FR-021, FR-023, FR-028) |
| I, II, XIII | Not touched: no aging date logic, action write or backend code |
