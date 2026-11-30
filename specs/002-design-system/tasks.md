---
description: "Task list for Phase 2 design system"
---

# Tasks: Phase 2 Design System

**Input**: Design documents in `specs/002-design-system/`: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: included, because the spec requires them (FR-019 to FR-024). They are written after the code they test (CLAUDE.md: UI is tested after).

## Conventions for every task

- Read `docs/design-system/rules.md` before UI work.
- Run commands with the Node version in `.nvmrc` (`nvm use`); the default shell has Node 18.
- Versions and verified behaviour come from [research.md](research.md).
- Paths are relative to the repository root. `DS` means `apps/web/src/shared/design-system`.
- No test name may start with an AC ID; `quality/ac-pending.json` is unchanged.
- Never disable, skip or weaken a check to make it pass.
- A violation case in `quality/violations/cases.js` follows its row in [contracts/checks.md](contracts/checks.md), edits source only through the runner, and expects the broken rule and the file, component or token in the output.
- **[P]**: can run in parallel with other [P] tasks in the same phase (different files, no unfinished dependency).

## Phase 1: Setup

- [X] T001 Add `class-variance-authority` 0.7.1, `@fontsource-variable/ibm-plex-sans` and `@fontsource-variable/plus-jakarta-sans` 5.3.0 to `apps/web/package.json` and run `pnpm install`
- [X] T002 Visual spike (research R6; Docker must be running, so ask the owner to start it): create `scripts/visual.js`, which fails with instructions when Docker is unavailable, starts `mcr.microsoft.com/playwright:v<installed @playwright/test version>-noble` for `linux/amd64` with the installed `playwright-core` mounted read-only, runs its `run-server` on a port published on 127.0.0.1 only, runs `playwright test -c playwright.visual.config.ts` with any extra arguments, always removes the container (also on SIGINT and SIGTERM) and exits with the test status
- [X] T003 Create `playwright.visual.config.ts` (testDir `apps/web/e2e/visual`, `connectOptions` with `exposeNetwork: '<loopback>'`, build and preview on port 4174, `snapshotPathTemplate` into `apps/web/e2e/__screenshots__` with no platform suffix, `updateSnapshots: 'none'`, one worker, reduced motion, trace kept on failure); add `testIgnore` for `visual/**` in `playwright.config.ts`; add the new config to `tsconfig.json`; add scripts `test:visual` and `test:visual:update` to `package.json`
- [X] T004 Prove the spike with a temporary spec in `apps/web/e2e/visual/` that waits for "API status: ok" and screenshots `/`: it passes twice on this machine, the mock's service worker works, and a stopped Docker fails with the instructions. Compare the image with one captured in CI: add a temporary step to `.github/workflows/ci.yml` that runs `pnpm test:visual:update` and uploads `apps/web/e2e/__screenshots__/` as an artifact with `if: always()`, then, after asking the owner, push and open a draft pull request, and download the artifact. Record the result in `specs/002-design-system/research.md` R6; if images differ, switch to the fallback in plan "Risks" and tell the owner. Delete the temporary spec, image and CI step

**Checkpoint**: the visual approach is settled. If Docker is unavailable, Phases 2 to 4 may proceed; Phase 5 may not.

---

## Phase 2: Foundational (blocks all stories)

- [X] T005 Create `DS/tokens.css` per [contracts/tokens.md](contracts/tokens.md) and research R1–R3: primitives in `:root` (data-model.md `Primitive token.name`, `Primitive token.raw value`), then `@theme { --*: initial; … }` (data-model.md `Theme token.name`, `Theme token.value`), then base rules for body and heading fonts, the `:focus-visible` ring and reduced motion
- [X] T006 Update `apps/web/src/app/styles.css` to import Tailwind, both font packages and `../shared/design-system/tokens.css`
- [X] T007 Create `DS/parseTokens.ts` (erasable TypeScript only, research R5): from the CSS text return primitives and theme tokens with name, group, declared value and resolved value; test it in `apps/web/test/parseTokens.test.ts` by importing `tokens.css?raw`. If the import is empty in Vitest, fails the architecture check or is transformed in the production build, fix the tool configuration (`vitest.config.ts`, `.dependency-cruiser.cjs`) without weakening a rule
- [X] T008 Update `scripts/violations.js` per contracts/checks.md: a case's command must be a step of `pnpm check` or start with `pnpm test:e2e` or `pnpm test:visual`; confirm a passing baseline for `pnpm check` and for each browser command used by a case before running the cases; update its header comment

**Checkpoint**: `pnpm build` and `pnpm test` pass. `pnpm lint` reports the placeholder's removed default classes until T020.

---

## Phase 3: User Story 1 - Screens are built from tokens and components (P1) 🎯 MVP

**Goal**: nine documented components on project tokens; the placeholder screen is rebuilt with them.

**Independent Test**: the production build shows the rebuilt placeholder in project colours and fonts, with unchanged loading, status and error messages; `pnpm check` and `pnpm test:e2e` pass.

### Components

Each task follows its row in [contracts/components.md](contracts/components.md) (data-model.md `Component.name`, `Component.variants`, `Component.states`): variants with `cva`, explicit props without `className` or `style`, semantic tokens only.

- [X] T009 [P] [US1] Create `DS/ui/internal/NoValue.tsx` (the "No value" indication)
- [X] T010 [P] [US1] Create `DS/ui/Button.tsx` (both variants per contracts/components.md "Buttons on any surface") and `DS/ui/Badge.tsx` (data-model.md `Component.variants`, `Component.states`)
- [X] T011 [P] [US1] Create `DS/ui/Card.tsx` and `DS/ui/PageLayout.tsx` (data-model.md `Component.variants`, `Component.states`)
- [X] T012 [P] [US1] Create `DS/ui/Input.tsx` and `DS/ui/Select.tsx` (data-model.md `Component.variants`, `Component.states`; "Component states": enabled, disabled, invalid)
- [X] T013 [US1] Create `DS/ui/StateView.tsx` (uses `Button`; data-model.md `Component.variants`, `Component.states`; "Component states": loading, empty, error)
- [X] T014 [US1] Create `DS/ui/KpiTile.tsx` (uses `NoValue`) and `DS/ui/Table.tsx` (uses `NoValue` and `StateView`; alignment comes from one column-type map; data-model.md `Component.variants`, `Component.states`; "Component states": value, no value)
- [X] T015 [US1] Export the nine components and their prop types from `DS/ui/index.ts`

### Tests

- [X] T016 [P] [US1] Write `apps/web/test/ui/Button.test.tsx`, `Badge.test.tsx`, `Card.test.tsx` and `PageLayout.test.tsx`: every variant, role, accessible name and disabled state
- [X] T017 [P] [US1] Write `apps/web/test/ui/Input.test.tsx` and `Select.test.tsx`: label, error linked to the control and marked invalid, disabled, multiline, placeholder option, change events
- [X] T018 [P] [US1] Write `apps/web/test/ui/StateView.test.tsx`: loading is a status, error is an alert, empty shows its message, retry only on error and calls `onRetry`
- [X] T019 [P] [US1] Write `apps/web/test/ui/Table.test.tsx` and `KpiTile.test.tsx`: left alignment for text, right alignment with tabular numerals for number and money cells and headers, caption and column headers, row order kept, no sort control, `null` shows "No value" and never `0`, empty state, focusable named scroll region

### Placeholder screen and documents

- [X] T020 [US1] Rebuild `apps/web/src/features/health/HealthScreen.tsx` per contracts/components.md "Placeholder screen"; `apps/web/test/health.test.tsx` and `apps/web/e2e/health.spec.ts` pass without changed assertions
- [X] T021 [US1] Add to `apps/web/e2e/health.spec.ts`: both fonts are loaded and no request leaves the app's origin
- [X] T022 [P] [US1] Write `docs/design-system/foundations.md`: colour, type, space, alignment and accessibility, naming every token of `tokens.css` by its variable name without repeating raw values, with the contrast pairs and the `border` restriction
- [X] T023 [P] [US1] Write `docs/design-system/components.md`: one `## <Name>` section per component with purpose, allowed variants, states, accessibility and the patterns that use it
- [X] T024 [P] [US1] Write `docs/design-system/patterns.md`: layout (positioning components with wrapper elements, DS-07 and DS-09), table, KPI tile, filters, data states and the aging highlight (amber "Aging" badge only), citing BR IDs without new rules; add any unclear rule to `docs/domain/open-questions.md`
- [X] T025 [US1] Run `pnpm check` and `pnpm test:e2e` and fix failures in `apps/web/`

**Checkpoint**: the placeholder screen runs on the design system.

---

## Phase 4: User Story 2 - Every token and variant can be seen and is accessible (P2)

**Goal**: the gallery shows everything; contrast, accessibility and keyboard use are tested.

**Independent Test**: open `/design-system` in the production build; the contrast and accessibility tests pass.

- [X] T026 [P] [US2] Create `DS/contrast.ts` with the pairs and restrictions of contracts/tokens.md "Contrast pairs" (data-model.md `Contrast pair.foreground`, `Contrast pair.background`, `Contrast pair.minimum`, `Contrast pair.use`, `Use restriction.colour token`, `Use restriction.reason`)
- [X] T027 [US2] Write `apps/web/test/contrast.test.ts`: compute WCAG ratios from the parsed `tokens.css`, name the failing pair and ratio, and enforce data-model.md "Coverage rule". If a plan value fails, report it to the owner; do not change it or the minimum
- [X] T028 [US2] Create `apps/web/src/app/gallery/Gallery.tsx` with section files beside it: every token from `parseTokens` (colour swatches as SVG with the parsed `fill`; one fixed class per other token), every component in every variant and state including long content, a wide table, an aging row, "no value" cells, Badges and Buttons in a `PageLayout` header, and all three data states; synthetic example text only
- [X] T029 [US2] Render the gallery for the path `/design-system` in `apps/web/src/app/App.tsx` (research R7)
- [X] T030 [US2] Write `apps/web/test/gallery.test.tsx`: the path renders the gallery without a network call, every parsed token is shown (a failure names the token) and every component appears
- [X] T031 [P] [US2] Extend `apps/web/e2e/a11y.spec.ts` to run the same WCAG tags on `/design-system`, opened directly and after reload
- [X] T032 [P] [US2] Write `apps/web/e2e/keyboard.spec.ts`: tab reaches every enabled gallery control and the table scroll region, focus is visibly outlined, controls operate by keyboard, at 768px the page does not scroll sideways, and with reduced motion emulated a component's transition duration is 0
- [X] T033 [US2] Add case C-28 (`pnpm test`) and C-29 (`pnpm test:e2e a11y`) to `quality/violations/cases.js`; confirm both are rejected with `pnpm check:violations`

**Checkpoint**: contrast and accessibility are proven.

---

## Phase 5: User Story 3 - Unintended visual changes are caught (P3)

**Goal**: the gallery and placeholder are compared with approved images, locally and in CI.

**Independent Test**: `pnpm test:visual` passes unchanged, fails with difference images after a token change, and passes after reverting.

- [X] T034 [US3] Write `apps/web/e2e/visual/visual.spec.ts`: full-page captures of `/` (after the status shows) and `/design-system` at 768px and 1280px (data-model.md `Approved image.screen`, `Approved image.width`), after `document.fonts.ready`, failing on any request outside the app's origin
- [X] T035 [US3] Generate the four images with `pnpm test:visual:update`, show them to the owner for approval, then run `pnpm test:visual` three times with no failure
- [X] T036 [US3] Add case C-32 (`pnpm test:visual`) to `quality/violations/cases.js`; confirm it is rejected and that no approved image or other file changes
- [X] T037 [US3] Update `.github/workflows/ci.yml`: run `pnpm test:visual` after `pnpm test:e2e`; keep the failure upload so it includes the expected, actual and difference images. On the draft pull request (ask the owner before pushing), time each CI step, add the expected cost of the violation cases still to come, and record it in `specs/002-design-system/evidence.md`. If the total nears 10 minutes, agree with the owner on faster violation runs or a separate job before continuing; do not only raise `timeout-minutes`

**Checkpoint**: visual changes are visible and reviewed.

---

## Phase 6: User Story 4 - Breaking a design rule is rejected (P4)

**Goal**: every automatable rule has a check with a repeatable violation.

**Independent Test**: `pnpm check:violations` rejects all cases for C-01 to C-18 and C-24 to C-32 and leaves `git status` unchanged.

- [X] T038 [P] [US4] Update `eslint.config.js`: build the DS-05 pattern from the primitive names in `DS/parseTokens.ts` and `tokens.css`, and reject `duration-<number>` and `delay-<number>` classes with a DS-03 message
- [X] T039 [P] [US4] Update `scripts/checks/raw-values.js` to report `var(--primitive-` outside `tokens.css` as DS-05, with tests in `scripts/tests/raw-values.test.js`
- [X] T040 [US4] Create `scripts/checks/ds-complete.js` per contracts/checks.md "DS-12 script" (data-model.md `Component.name`, `Theme token.name`, `Primitive token.name`), test it in `scripts/tests/ds-complete.test.js`, and add it to `scripts/lint.js`
- [X] T041 [US4] Add cases C-24 (also asserts removed classes are rejected inside `cva`) and C-25 to `quality/violations/cases.js`
- [X] T042 [US4] Add cases C-26, C-27, C-30 and C-31 to `quality/violations/cases.js`; C-31 is two cases with the same ID, one for `pnpm lint` (component and token missing from the docs, gallery or test) and one for `pnpm test` (token the gallery does not show)
- [X] T043 [US4] Require C-01 to C-18 and C-24 to C-32 in `scripts/violations.js`, then run `pnpm check:violations`: every case rejected, including all Phase 1 cases, and `git status` unchanged
- [X] T044 [US4] Update `docs/design-system/rules.md`: enforcement per rule, what stays with review (DS-09; DS-11 on future screens), and DS-07 reworded to "variants are declared with `cva`; components accept no class names or styles"

**Checkpoint**: the system is binding.

---

## Phase 7: Polish and cross-cutting

- [X] T045 [P] Update `docs/design-system/README.md`: link all documents; `tokens.css` is the source of values
- [X] T046 [P] Update `docs/frontend-plan.md` (§3.2 `inverse` tokens and chosen shades; §3.4 primitives outside `@theme`; §3.5 DS-07; §6–7 `pnpm test:visual`) and `docs/system-design.md` §7 commands
- [X] T047 [P] Update `CLAUDE.md` (add `test:visual` and `test:visual:update`; Docker is needed for them and for `check:violations`), `.claude/skills/design-system/SKILL.md` (run both browser commands after UI changes) and `.github/pull_request_template.md` (screenshot changes)
- [X] T048 [P] Add to `.github/CODEOWNERS`: `/playwright.visual.config.ts`, `/apps/web/src/shared/design-system/contrast.ts` and `parseTokens.ts`
- [X] T049 Check the diff against SC-006 and SC-007: no styling in `apps/web/src/features/` or `apps/web/src/app/` outside the design system but layout, and no change in `packages/` or to mock behaviour
- [X] T050 Run [quickstart.md](quickstart.md) scenarios 1–9 and scenarios 4–6 three times; record results in `specs/002-design-system/evidence.md`
- [X] T051 After the owner confirms, push and mark the draft pull request ready (or open it), using the template; confirm CI passes all four commands in under 10 minutes on three runs, download check of the artifact configuration included, and record it in `evidence.md`. If CI is over 10 minutes, report it to the owner

---

## Dependencies and execution order

```text
Setup (T001–T004) → Foundational (T005–T008) → US1 → US2 → US3
                                                  US2 → US4 → Polish
                                                  US3 → US4 (T043 needs C-32)
```

- US1 has no dependency on other stories.
- US2 needs the components of US1.
- US3 needs the gallery of US2.
- US4 needs the tests of US1 and US2; its tasks T038–T042 can start after US2, and T043 waits for US3.

## Parallel opportunities

| Phase | Can run together |
|---|---|
| US1 | T009–T012; then T016–T019; T022–T024 |
| US2 | T026 beside T028; T031 and T032 |
| US4 | T038 and T039 |
| Polish | T045–T048 |

## Implementation strategy

1. Setup and Foundational. The spike comes first because it carries the largest risk.
2. **MVP**: US1. Stop, run `pnpm check` and `pnpm test:e2e`, look at the screen.
3. US2, then US3. The owner reviews the gallery before approving images.
4. US4, then Polish and the pull request.

Commit after each phase when the owner asks. `pnpm check` must pass at the end of every phase from US1 on.
