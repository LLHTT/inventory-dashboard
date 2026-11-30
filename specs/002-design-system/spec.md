# Feature Specification: Phase 2 Design System

**Feature Branch**: `phase-2-design-system`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Phase 2 (design system) from docs/frontend-plan.md §8. Add the remaining design-system docs (foundations, components, patterns), tokens.css with the values in plan §3.1–3.3, the nine components in plan §3.4, the /design-system gallery, visual test setup, and the checks still missing for the rules in docs/design-system/rules.md. Rebuild the placeholder screen with the new components. Done when contrast, accessibility and visual tests pass, and a deliberate violation of each new automated check fails. Out of scope: contracts, domain rules, mock behaviour, business screens, new component or table libraries, and dark mode."

The users of this feature are the people and agents who build the product: the project owner, contributors and coding agents. Token values, component names and tool choices are fixed by [`docs/frontend-plan.md`](../../docs/frontend-plan.md) §2–3 and [ADR-0008](../../docs/adr/0008-ui-stack.md) and are not restated here. Rules DS-01 to DS-12 are defined in [`docs/design-system/rules.md`](../../docs/design-system/rules.md).

## Clarifications

### Session 2026-11-30

- Q: Should the visual tests run as part of `pnpm test:e2e`, or as a separate command? → A: A separate command. `pnpm test:e2e` runs the journey and accessibility tests without a container, `pnpm test:visual` runs the visual tests in the pinned container, and CI runs both.
- Q: Does the table component need clickable column headers for sorting? → A: No. The table shows rows in the order it receives them and has no sorting controls.
- Q: How should the rule "callers pass layout classes only" to design-system components be enforced? → A: Components accept no class names at all. Screens position them with a surrounding layout element, and the type check rejects anything else.
- Q: How should an aging vehicle be highlighted in the inventory table? → A: With an amber "Aging" badge in the vehicle's row only. There is no row tint and no separate aging section.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Screens are built from tokens and components (Priority: P1)

A contributor builds a screen using only the project's tokens and its nine components, guided by the design-system docs. The placeholder screen is rebuilt this way and behaves as before.

**Why this priority**: Every business screen in Phases 4 and 5 depends on these parts. Without them nothing else in this phase has anything to verify.

**Independent Test**: Open the rebuilt placeholder screen in the production build and confirm that it uses the project's colours and fonts, shows the same loading, status and error messages as before, and contains no styling of its own beyond layout.

**Acceptance Scenarios**:

1. **Given** the production build, **When** the placeholder screen loads, **Then** it is composed from design-system components and shows the status returned by the mock.
2. **Given** the mocked route has not answered or returns an error, **When** the placeholder screen loads, **Then** it shows the loading or error view of the shared state component, with the same meaning as before.
3. **Given** a browser with no internet access beyond the app itself, **When** any screen loads, **Then** headings and body text use the project fonts.
4. **Given** a contributor who needs a component, **When** they read the design-system docs, **Then** they find its purpose, allowed variants and the pattern that uses it.

---

### User Story 2 - Every token and variant can be seen and is accessible (Priority: P2)

The owner or a contributor opens the gallery and sees every token and every component in every variant and state. Automated tests confirm that the colour pairs have enough contrast and that the gallery and the screen have no detectable accessibility defects.

**Why this priority**: The gallery is the review surface and the test target. Accessibility is proven here once, before business screens reuse the components.

**Independent Test**: Open `/design-system`, compare it with the token file and component list, then run the contrast and accessibility tests.

**Acceptance Scenarios**:

1. **Given** the production build, **When** `/design-system` is opened directly or reloaded, **Then** it shows every token and every component with each variant and state, without sign-in and without store data.
2. **Given** the semantic colour tokens, **When** the contrast test runs, **Then** every documented foreground and background pair meets its required ratio.
3. **Given** the gallery and the placeholder screen, **When** the accessibility test runs, **Then** it reports no WCAG 2.2 A or AA violations.
4. **Given** the gallery, **When** a user moves through it with the keyboard only, **Then** every interactive component is reachable, shows a visible focus indicator and can be operated.

---

### User Story 3 - Unintended visual changes are caught (Priority: P3)

A contributor changes a token or component. The visual test compares the gallery and the placeholder screen with approved images and shows what differs.

**Why this priority**: It protects the look and alignment that type and lint checks cannot see, but it needs the components and gallery first.

**Independent Test**: Run the visual test on an unchanged repository (passes), change a spacing or colour token (fails with a difference image), then revert.

**Acceptance Scenarios**:

1. **Given** an unchanged repository, **When** the visual test runs locally or in CI, **Then** it passes in both, against the same approved images.
2. **Given** a visible change to a component or token, **When** the visual test runs, **Then** it fails and provides the expected, actual and difference images.
3. **Given** a failed visual test in CI, **When** the contributor opens the run, **Then** the difference images are available for download.
4. **Given** an intended visual change, **When** the contributor updates the approved images with the documented command, **Then** the changed images appear in the pull request under a path the owner reviews.
5. **Given** the pinned environment is unavailable on a contributor's machine, **When** the visual test is requested, **Then** it fails with instructions. It does not skip or pass.

---

### User Story 4 - Breaking a design rule is rejected (Priority: P4)

A contributor or agent breaks a design-system rule, such as using a default theme colour or adding a component without documenting it. A check fails and names the rule and the file.

**Why this priority**: It keeps the system binding (constitution XIV) as screens are added. It needs the tokens, components and gallery to exist.

**Independent Test**: Introduce one deliberate violation per row of the Check Inventory and confirm that the named check fails for that reason.

**Acceptance Scenarios**:

1. **Given** a passing repository, **When** any one violation from the Check Inventory is introduced, **Then** the owning command fails and its output names the broken rule and the file, component or token.
2. **Given** the deliberate violations, **When** CI runs, **Then** it verifies that every one is rejected, without leaving any violation in the code.
3. **Given** the rules document, **When** a contributor reads it after this phase, **Then** it states for each rule which part a check enforces and which part relies on review.

### Edge Cases

- A value is missing, for example a KPI with no result or an empty table cell: the component shows a "no value" indication with a text alternative. It never shows zero, a blank that reads as zero, or an invented value (constitution III).
- Content is much longer than usual (long make or model names, very large amounts): it wraps or scrolls within its component without hiding content or breaking the page layout.
- A table is wider than a narrow screen: the table scrolls inside its own region, which is reachable by keyboard; the page does not scroll sideways.
- Muted text on the page background: the muted colour is allowed on white surfaces only, so that pairing is not offered by any component.
- The accent colour on a light surface: no component offers it, and the contrast test records it as allowed on dark surfaces only.
- A token value taken from the plan fails the contrast test: the failure is reported to the owner. The value is not changed silently and the threshold is not lowered.
- A user prefers reduced motion: component motion is removed or minimised.
- A font fails to load: text stays readable in a fallback font.
- The visual test runs while a loading animation or caret is visible: captures are stable across runs.
- The gallery shows token values: it reads them from the token source and holds no copy of raw values.

## Requirements *(mandatory)*

### Functional Requirements

**Documentation**

- **FR-001**: `docs/design-system/` MUST gain `foundations.md` (colour, type, space, alignment, accessibility), `components.md` (usage and allowed variants of each component) and `patterns.md` (layout, table, KPI tile, filters, data states, aging highlight), as in plan §3.4.
- **FR-002**: The design-system README MUST link all documents and point to the token file as the source of token values. `CLAUDE.md`, the plan, the system design and the `design-system` skill MUST be updated wherever this phase makes them wrong, including the plan §7 and system design descriptions of which command runs the visual tests.
- **FR-003**: Patterns MUST reference business rules by ID and MUST NOT define new business rules. A missing or unclear rule goes to `docs/domain/open-questions.md`.

**Tokens**

- **FR-004**: One token file MUST hold every raw colour, size and font value, with the values of plan §3.1–3.3, in two layers: primitive and semantic.
- **FR-005**: The `link`, `danger`, `success` and `warning` colours MUST be new darker shades that pass the contrast test, recorded as primitives and documented.
- **FR-006**: Default theme colours, sizes, fonts, radii, shadows, breakpoints and motion values MUST NOT be available; only the project's values for these are usable (DS-03). Multiples of the project's spacing base, and numeric border width, opacity and stacking order, are not theme values and remain available.
- **FR-007**: Fonts MUST be served by the app itself, with no request to another host.

**Components**

- **FR-008**: The design system MUST provide exactly Button, Badge, Card, Input, Select, Table, KpiTile, StateView and PageLayout, each with a declared, documented set of variants. Components MUST accept no class names or style overrides; callers position them with surrounding layout elements, and the type check MUST reject anything else (DS-07).
- **FR-009**: Variants MUST be limited to what the patterns and the planned screens of system design §6 need.
- **FR-010**: Input and Select MUST have a visible label, a disabled state and an error message that assistive technology associates with the control. Select MUST use the browser's native control.
- **FR-011**: Table MUST align text left and numbers and money right with tabular numerals, with each header matching its column, decided by the declared column type rather than by each caller (DS-08). Column headers and the table's name MUST be available to assistive technology. The table MUST show rows in the order received and MUST NOT offer sorting controls.
- **FR-012**: StateView MUST provide loading, empty and error views (DS-11). Loading and error MUST be announced to assistive technology, and the error view MUST allow an optional retry.
- **FR-013**: KpiTile MUST show a label, a value or "no value", and an optional supporting note.
- **FR-014**: Colour MUST NOT carry meaning alone; the aging indication and every status badge MUST include a text label (DS-10). An aging vehicle in a table MUST be marked by an amber "Aging" badge in its row; the table MUST NOT tint rows or split aging vehicles into a separate section (BR-30). The patterns document and the gallery MUST show this.
- **FR-015**: Components MUST receive content ready to display. They MUST NOT compute, format, default or fetch data, or contain business rules or policy values (constitution III, VI, XII).
- **FR-016**: Components MUST use semantic tokens only (DS-05), and spacing between components MUST be set by parent layouts (DS-09).

**Gallery and placeholder screen**

- **FR-017**: The `/design-system` address MUST show every token and every component with each variant and state, in development and in the production build, using synthetic example content.
- **FR-018**: The placeholder screen at `/` MUST be rebuilt with the new components and MUST keep its existing behaviour: it reads the mocked status through the shared API client and shows loading, status and error.

**Verification**

- **FR-019**: A contrast test MUST read the token values and check every documented semantic pair: at least 4.5:1 for text and 3:1 for focus indicators, control borders and other non-text uses. A semantic colour with no documented pair or use restriction MUST fail the test.
- **FR-020**: Component tests MUST cover each component's variants, accessible names and states, including the three data states.
- **FR-021**: Accessibility tests MUST cover the gallery and the placeholder screen.
- **FR-022**: Visual tests MUST compare the gallery and the placeholder screen with approved images, at 768px and 1280px widths, in one pinned container environment used both locally and in CI.
- **FR-023**: `pnpm test:visual` MUST run the visual tests in the pinned container. `pnpm test:e2e` MUST run the journey and accessibility tests without needing a container. A separate documented command MUST update the approved images; updating MUST never happen as part of a test run.
- **FR-024**: Every check in the Check Inventory MUST be active, MUST fail on its violation, and MUST have a repeatable deliberate violation that CI runs and that leaves the code as it found it.
- **FR-025**: The existing checks MUST keep rejecting their violations and MUST NOT be weakened. DS-05 MUST cover every primitive in the token file, including new ones.
- **FR-026**: CI MUST run all new checks on every pull request and on the main branch, and MUST upload the difference images when a visual test fails.
- **FR-027**: `docs/design-system/rules.md` MUST state, for every rule, what enforces it after this phase and what still relies on review. DS-07 MUST be reworded in the rules and the plan: callers pass no class names to components.

### Check Inventory

Numbering continues from Phase 1. Each row needs one deliberate violation. Where a row names several, each must be reported.

| ID | Check | Deliberate violation |
|---|---|---|
| C-24 | DS-03: only project theme values exist | A default theme colour, size, radius, shadow, font and breakpoint class |
| C-25 | DS-05 covers new primitives | A new primitive colour used by a component or screen |
| C-26 | DS-07: only declared variants, no overrides | An undeclared variant, a class name and a style override passed to a component |
| C-27 | DS-08: column alignment | A numeric column and its header rendered left-aligned |
| C-28 | DS-10: contrast | A semantic colour pair below its ratio, and a semantic colour with no documented pair |
| C-29 | DS-10: accessibility of the gallery | An accessibility defect in the gallery |
| C-30 | DS-11: data states | A data state view that is missing or not announced |
| C-31 | DS-12: change completeness | A new component, and separately a new token, missing from the docs, the gallery or the tests |
| C-32 | Visual comparison | A visible change to a component or token |

**Review only**: DS-09 (spacing set by parent layouts); and, for DS-11, that each data region of a future screen actually uses the state views, which the screen's own tests cover from Phase 4.

### Key Entities

- **Token**: a named design value. A primitive holds a raw value; a semantic token refers to a primitive and states its use and allowed pairings.
- **Component**: one of the nine shared UI parts, with its declared variants and states, documentation, gallery entry and tests.
- **Pattern**: documented guidance on combining components for a recurring need.
- **Approved image**: a stored screenshot of the gallery or a screen at one width, reviewed by the owner when it changes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the nine components and of the tokens appear in both the docs and the gallery.
- **SC-002**: 100% of documented colour pairs meet their contrast ratio, and the gallery and placeholder screen have zero WCAG 2.2 A or AA violations detected.
- **SC-003**: 100% of the checks C-24 to C-32, and all Phase 1 violations, are rejected.
- **SC-004**: All checks pass on the unchanged repository, locally and in CI, in 3 consecutive runs with no intermittent failure, including visual tests.
- **SC-005**: A pull request receives its full CI result within 10 minutes.
- **SC-006**: The placeholder screen has no styling outside the design system other than layout.
- **SC-007**: Zero contracts, domain rules, mock behaviours, business screens, component or table libraries, or dark-mode styles are added or changed.

## Assumptions

- The small styling helpers already decided in ADR-0008 (variant declaration) and the self-hosted font packages of plan §3.3 are not component libraries and may be added. A minimal way to serve the second address is chosen at planning time.
- The nine components are the full set. Dialogs, toasts, comboboxes and pagination controls are not components in this phase; pagination can be composed from Button when Phase 4 needs it.
- The gallery is public in the production build because it holds no store data. It is not a protected route, so it adds nothing to the isolation tests.
- Visual testing needs a container runtime, which is free for this project. It is the only check that needs one; `pnpm check` and `pnpm test:e2e` do not.
- The 768px and 1280px widths are enough to cover narrow and desktop layouts. Phone widths are not required.
- The project is light mode only.
- No acceptance criterion is implemented in this phase, so the pending list is unchanged and no test is named after a criterion.
- Automated accessibility tests detect only some defects; keyboard use and "colour alone" are also checked in review.
- The design is inspired by Keyloop's public website and uses no Keyloop logo or brand assets.

## Constitution Compliance

| Principle | How this spec complies |
|---|---|
| Delivery Scope, IX | Frontend only; no backend, contract or mock change; no new library beyond ADR-0008 and plan §3 |
| III | Components never default or invent a value; missing shows as "no value" (FR-015) |
| V, XI | No store data or protected route is added |
| VI | No threshold or action list appears in components (FR-015) |
| VII | No business rule is built; no criterion is claimed |
| VIII | Only the Phase 2 items of the plan; variants limited to planned needs (FR-009) |
| XII | Components live in shared code, import no feature and fetch nothing |
| XIV | The system is completed and its automatable rules are enforced; no check is weakened (FR-025) |
| I, II, IV, X, XIII | Not touched: no vehicle data, action log, domain or backend code |
