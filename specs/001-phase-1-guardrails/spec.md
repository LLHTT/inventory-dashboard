# Feature Specification: Phase 1 Guardrails

**Feature Branch**: `phase-1-guardrails`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Phase 1 (guardrails) from docs/frontend-plan.md §8. Set up the pnpm workspace, the tooling for `pnpm check` and `pnpm test:e2e`, Claude Code hooks, a design-system skill, CODEOWNERS, a pull request template and CI (plan §3.6, §6, §7). Include a thin slice: a placeholder screen calls one mocked route through shared/api and the contracts. Done when the slice passes CI, and a deliberate violation of each automated check set up in this phase fails. Out of scope: design system components, domain rules, business screens."

The users of this feature are the people and agents who build the product: the project owner, contributors and coding agents. Tool choices are fixed by [`docs/frontend-plan.md`](../../docs/frontend-plan.md) and are not restated here.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A working slice, verified end to end (Priority: P1)

A contributor takes a clean copy of the repository, installs it, starts the app and sees a placeholder screen showing a response from a mocked route. The same slice is verified by one command locally and by the same checks on every pull request.

**Why this priority**: Every later phase builds on this path from screen to mock. Checks cannot be trusted until there is real code for them to run against.

**Independent Test**: From a clean copy, install, start the app, run both check commands, then open a pull request and see the same checks pass.

**Acceptance Scenarios**:

1. **Given** a clean copy of the repository and the required runtime, **When** the contributor installs dependencies and starts the app, **Then** the placeholder screen shows the status returned by the mocked route.
2. **Given** the production build, **When** it is opened in a browser, **Then** the placeholder screen shows the same status from the mock.
3. **Given** the mocked route returns an error or a response that breaks the shared contract, **When** the placeholder screen loads, **Then** it shows an error message and no unvalidated data.
4. **Given** an unchanged repository, **When** the contributor runs `pnpm check` and `pnpm test:e2e`, **Then** both pass.
5. **Given** a pull request, **When** CI runs, **Then** it runs both commands and reports their result on the pull request.

---

### User Story 2 - Violations are rejected (Priority: P2)

A contributor or agent breaks a project rule, such as importing the mock from a screen or skipping a test. A check fails and says which rule was broken and where.

**Why this priority**: A check that has never failed is unproven. This is half of the phase's definition of done.

**Independent Test**: Introduce one deliberate violation per check in the Check Inventory and confirm that the named check fails for that reason.

**Acceptance Scenarios**:

1. **Given** a passing repository, **When** any one violation from the Check Inventory is introduced, **Then** the command that owns that check fails and its output names the broken rule and the file.
2. **Given** the deliberate violations for the checks in `pnpm check`, **When** CI runs, **Then** it verifies that every one is rejected, without leaving any violation in the code.
3. **Given** a check in `pnpm check` that stops detecting its violation, **When** CI runs, **Then** CI fails.
4. **Given** a failed browser or accessibility test in CI, **When** the contributor opens the run, **Then** the trace is available for download.

---

### User Story 3 - Agents get guidance and fast feedback (Priority: P3)

A coding agent receives the design-system rules before UI work, learns of a lint violation right after editing a file, and cannot report work as finished while the full check fails.

**Why this priority**: It catches mistakes earlier and cheaper than CI, but CI already protects the main branch without it.

**Independent Test**: In an agent session, edit a file so that it breaks a lint rule, then try to finish the session with a failing check.

**Acceptance Scenarios**:

1. **Given** an agent session, **When** the agent edits a file and introduces a lint violation, **Then** the violation is returned to the agent immediately.
2. **Given** a failing `pnpm check`, **When** the agent tries to finish, **Then** it is stopped and shown the failure.
3. **Given** a failure that the agent cannot fix, **When** it tries to finish again, **Then** it can end the session without looping forever, and the failure remains visible.
4. **Given** a task that touches UI, **When** the agent loads the design-system skill, **Then** it receives the current rules from `docs/design-system/`, not a separate copy.

---

### User Story 4 - The owner controls changes to the guardrails (Priority: P4)

The project owner can see when a change touches the guardrails, reviews every pull request against the same record, and knows that a change cannot be merged into the main branch while CI fails.

**Why this priority**: It protects the guardrails from being weakened, which matters once they exist.

**Independent Test**: Open a pull request that changes a protected path while a check fails.

**Acceptance Scenarios**:

1. **Given** a new pull request, **When** it is opened, **Then** its description asks for acceptance criteria, design-system rules, screenshots and the constitution check.
2. **Given** a change to tokens, lint settings, hooks, snapshots or CI, **When** a pull request is opened, **Then** the code ownership file assigns those paths to the project owner.
3. **Given** a pull request with a failing CI check, **When** anyone, including the owner, tries to merge it into the main branch, **Then** the merge is blocked.

### Edge Cases

- The runtime is older than the required version: installation fails with a message naming the required version.
- The test browser is not installed: the browser tests fail and say how to install it. They do not skip.
- A violation run fails or is interrupted: the files it changed are restored.
- A check finds no files to inspect, for example a rule about a folder that has no code yet: the rule is still active and its deliberate violation still fails.
- A guardrail tool is misconfigured or crashes: the command fails.
- The pull request author is the only code owner: no review is requested, and the owner checks changes to protected paths before merging.
- The mocked route never answers: the placeholder screen shows loading, not stale or invented data.
- A comment turns off a lint rule, or a test is skipped or singled out so that others do not run: CI rejects it.

## Requirements *(mandatory)*

### Functional Requirements

**Workspace and commands**

- **FR-001**: The repository MUST be one workspace with separate parts for the web app, the shared contracts, the domain rules and the mock API, as in plan §5. The domain part MUST contain no business rules in this phase.
- **FR-002**: The repository MUST declare the required runtime and package manager versions, and installation MUST fail on an unsupported runtime.
- **FR-003**: The commands `pnpm install`, `pnpm dev`, `pnpm build`, `pnpm test`, `pnpm check` and `pnpm test:e2e` MUST work as described in `CLAUDE.md`, and `CLAUDE.md` MUST describe them as built.
- **FR-004**: `pnpm check` MUST run the type check, lint, architecture checks, tests and acceptance coverage, and MUST fail if any of them fails.
- **FR-005**: `pnpm test:e2e` MUST run the browser and accessibility tests against the production build.

**Thin slice**

- **FR-006**: A placeholder screen MUST show the status returned by one mocked route. The route MUST be the health route of the system design, which needs no sign-in and holds no store data.
- **FR-007**: The screen MUST reach the route only through the shared API client, and the client MUST validate the response against the shared contract.
- **FR-008**: The screen MUST have loading and error views.
- **FR-009**: The mock MUST be loaded only as plan §5 describes, in both the development app and the production build, and in tests.
- **FR-010**: The slice MUST be covered by a contract test, a component or integration test, a browser test and an accessibility test.
- **FR-011**: The placeholder screen MUST follow the design-system rules that are automated in this phase. It MUST NOT introduce design-system components or tokens.

**Checks**

- **FR-012**: Every check in the Check Inventory MUST be active and MUST fail on its violation, naming the rule and the file where the tool supports it.
- **FR-013**: The deliberate violations for C-01 to C-18 MUST be repeatable by one command, MUST run in CI, and MUST leave the code as they found it. C-19 to C-23 are shown once by hand and recorded in the pull request.
- **FR-014**: The acceptance coverage check MUST read the criterion IDs from `docs/domain/acceptance-tests.md` and exclude AC-10, 11, 12 and 33 as deferred. A checked-in pending list MUST name every other criterion that is not yet implemented. The check MUST fail when:
  - a criterion in scope has no test whose name starts with its ID and is not on the pending list;
  - a test name starts with a pending or deferred criterion ID;
  - the pending list holds a deferred, unknown or repeated ID.
- **FR-015**: In this phase the pending list MUST hold all 30 non-deferred criteria. Each later phase removes the criteria it implements, and the list MUST be empty by Phase 6. The check MUST report how many criteria are covered, pending and deferred.
- **FR-016**: No check in this phase MUST be satisfied by a placeholder test that claims an acceptance criterion it does not verify.

**Agent compliance**

- **FR-017**: After an agent edits a file, that file MUST be linted and violations returned to the agent.
- **FR-018**: When an agent tries to finish, `pnpm check` MUST run and a failure MUST block finishing once, without an endless loop.
- **FR-019**: Hook settings MUST be stored in the repository so that they apply to every contributor.
- **FR-020**: A `design-system` skill MUST direct the agent to the rules in `docs/design-system/` before UI work.

**Review, protection and CI**

- **FR-021**: A code ownership file MUST list the tokens, lint settings, hooks, visual snapshots, CI definition, acceptance pending list and the ownership file itself, owned by the project owner's personal account. Paths that do not exist yet MUST be listed where their location is already decided.
- **FR-022**: A pull request template MUST record acceptance criteria, design-system rules, screenshots and the constitution check.
- **FR-023**: CI MUST run `pnpm check`, `pnpm test:e2e` and the deliberate violations on every pull request and on the main branch, and MUST upload traces when browser tests fail.
- **FR-024**: Changes MUST reach the main branch only through a pull request with passing CI. This MUST apply to the repository owner too, with no bypass. No approving review is required, and required code owner review MUST stay off until someone other than the author can approve.
- **FR-025**: `docs/design-system/rules.md` MUST state which rules are enforced by a check after this phase and which still rely on review. Plan §6 MUST describe the pending list, and plan §3.6 MUST state the limits of a personal account.

### Check Inventory

Each row needs one deliberate violation. Where a row names several violations, one case may contain them all, and each must be reported.

| ID | Check | Deliberate violation | Runs in |
|---|---|---|---|
| C-01 | Strict type check | A type error | `pnpm check` |
| C-02 | General lint | A lint error | `pnpm check`, on-edit hook |
| C-03 | DS-01: raw values only in the token file | A raw colour, size or font value elsewhere | `pnpm check` |
| C-04 | DS-02: no arbitrary style values | An arbitrary class value | `pnpm check` |
| C-05 | DS-04: no inline style property | An inline style | `pnpm check` |
| C-06 | DS-05: no primitive tokens in components | A primitive colour used by a screen | `pnpm check` |
| C-07 | DS-06: no raw controls in features | A raw button, input, select and table in a feature | `pnpm check` |
| C-08 | No disabled checks | A comment that turns off a lint rule or type check | `pnpm check`, CI |
| C-09 | No skipped or focused tests | A skipped test and a focused test | `pnpm check`, CI |
| C-10 | No imports between features | One feature importing another | `pnpm check` |
| C-11 | App imports features only through their entry | A deep import into a feature | `pnpm check` |
| C-12 | Web never imports domain rules directly | A direct import | `pnpm check` |
| C-13 | Only the two named files import the mock | An import from another file, and each allowed file importing the other's entry | `pnpm check` |
| C-14 | Only the shared API client calls the network | A network call elsewhere | `pnpm check` |
| C-15 | Domain folder boundaries | `inventory` and `actions` importing each other | `pnpm check` |
| C-16 | Features import only shared code and contracts (constitution XII) | A feature importing from the app layer | `pnpm check` |
| C-17 | Unit, contract, component and integration tests | A failing test in each of the contract and component or integration layers, and one unit test | `pnpm test`, `pnpm check` |
| C-18 | Acceptance coverage | A criterion with no test that is not pending; a pending criterion with a test; a test claiming a deferred criterion; a deferred, unknown and repeated ID on the pending list | `pnpm check` |
| C-19 | Browser journey test | A screen that no longer shows the status | `pnpm test:e2e` |
| C-20 | Accessibility test | An accessibility defect on the screen | `pnpm test:e2e` |
| C-21 | On-edit hook | An edit that adds a lint violation | Agent session |
| C-22 | On-finish hook | Finishing while `pnpm check` fails | Agent session |
| C-23 | Required CI on the main branch | Merging a pull request with failing CI | Repository host |

**Not set up in this phase** (they need tokens, components or the gallery, and move to Phase 2 or stay with review): visual tests, DS-03 theme reset, DS-07, DS-08, DS-09, DS-10 contrast test, DS-11, DS-12.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From a clean copy with the required runtime, a contributor sees the placeholder status with two commands.
- **SC-002**: All checks pass on the unchanged repository, locally and in CI, in 3 consecutive runs with no intermittent failure.
- **SC-003**: 100% of the checks in the Check Inventory reject their deliberate violation. C-01 to C-18 are repeatable by command; C-19 to C-23 are shown once and recorded in the pull request.
- **SC-004**: A pull request receives its full CI result within 10 minutes.
- **SC-005**: A lint violation introduced by an agent edit is reported back within 15 seconds of the edit.
- **SC-006**: Zero business rules, business screens or design-system components are added.

## Assumptions

- The health route is the one mocked route. A protected route would require sign-in and isolation tests, which belong to later phases.
- The contracts hold only what the health route and the shared error format need.
- Tool-specific checks that have no code to act on yet are still configured now and proven with throwaway violating files.
- The repository belongs to the owner's personal GitHub account, so there are no teams or organization-wide rules.
- Turning on required CI for the main branch changes repository settings. It is done only after the owner confirms, and needs a first successful CI run.
- The repository is public and has one collaborator, so branch protection is available at no cost. If it became private on a free plan, the requirement could not be enforced.
- Limits of a personal account with one collaborator: the code ownership file informs but does not block, because GitHub does not allow self-approval; and the owner can still change or remove branch protection. The protected paths therefore rely on the owner's own check before merging.
- The demo controls, seed data, sign-in, routing between business screens, deployment and README belong to later phases.
- Visual tests move to Phase 2, when there is a design-system gallery to test. This phase needs no container runtime.
- This is an assignment that demonstrates system design, so the tooling stays minimal and free.

## Constitution Compliance

| Principle | How this spec complies |
|---|---|
| Delivery Scope, IX | Frontend, shared contracts and mock only; no backend |
| III | The screen shows only what the mock returns, with no default values (FR-007, FR-008) |
| V, XI | No store data or protected route is added (FR-006) |
| VII | No business rule is built; no criterion is claimed without a real test (FR-016) |
| VIII | Only the Phase 1 items of the plan |
| X, XIII | Domain folder boundaries are checked from the start (C-15) |
| XII | Feature boundaries are checked (C-10, C-11, C-14, C-16) |
| XIV | Automatable rules that need no tokens are enforced; disabling a check is rejected (C-03 to C-09) |
| I, II, IV, VI | Not touched: no vehicle data, action log or policy values |
