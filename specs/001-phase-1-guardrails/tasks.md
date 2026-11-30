---
description: "Task list for Phase 1 guardrails"
---

# Tasks: Phase 1 Guardrails

**Input**: Design documents in `specs/001-phase-1-guardrails/`: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: included, because the spec requires them (FR-010, C-17). They are written after the code they test (CLAUDE.md: framework setup is tested after). No test name may start with an AC ID in this phase (FR-016).

## Conventions for every task

- Run commands with the Node version in `.nvmrc` (`nvm use`); the default shell has Node 18.
- Versions come from [research.md](research.md) R2. Package names: `web`, `@inventory/contracts`, `@inventory/domain`, `@inventory/mock-api`.
- Check scripts are plain ESM JavaScript in `scripts/`. Prefer the smallest solution that meets the requirement.
- Paths are relative to the repository root.
- **[P]**: can run in parallel with other [P] tasks in the same phase (different files, no unfinished dependency).

## Phase 1: Setup

- [X] T001 Create `package.json` (private, `"type": "module"`, `packageManager` `pnpm@12.23.0`, `engines.node` `^22.22.2`), `pnpm-workspace.yaml` (`apps/*`, `packages/*`, `engineStrict: true`), `.nvmrc` (`22.23.3`) and `.gitignore` (`node_modules`, `dist`, `test-results`, `playwright-report`, `*.tsbuildinfo`, `.claude/settings.local.json`)
- [X] T002 Create `tsconfig.base.json` with `strict`, `noUncheckedIndexedAccess`, `noEmit` and bundler module resolution
- [X] T003 [P] Create `package.json`, `tsconfig.json` and `src/index.ts` for `packages/contracts` (depends on `zod`) and `packages/domain`; in `packages/domain/src/` add empty modules `shared/index.ts`, `inventory/index.ts`, `actions/index.ts` with no rules
- [X] T004 [P] Create `packages/mock-api/package.json` (exports only `./browser` and `./node`; depends on `@inventory/contracts` and `msw`) and `packages/mock-api/tsconfig.json`
- [X] T005 [P] Create `apps/web/package.json` (React, TanStack Query, `@inventory/contracts`, `@inventory/mock-api`, not `@inventory/domain`), `apps/web/vite.config.ts` (React and Tailwind plugins), `apps/web/tsconfig.json`, `apps/web/index.html` (`lang`, title), `apps/web/.env` (`VITE_API_MODE=mock`) and `apps/web/src/app/styles.css` (only `@import "tailwindcss";`)
- [X] T006 Add the root dev dependencies, run `pnpm install` to create `pnpm-lock.yaml`, and approve only the dependency build scripts that are required in `pnpm-workspace.yaml`

---

## Phase 2: Foundational (blocks all stories)

- [X] T007 [P] Create `eslint.config.js` with `@eslint/js` and `typescript-eslint` recommended rules and `react-hooks`, ignoring `dist`, reports and `apps/web/public/mockServiceWorker.js`
- [X] T008 [P] Create `vitest.config.ts` with projects for `packages/*` and `scripts/tests` (Node) and `apps/web` (jsdom, setup file `apps/web/test/setup.ts`)
- [X] T009 Add root scripts to `package.json`: `dev`, `build`, `typecheck` (every package and app), `lint` (`eslint . --max-warnings 0`), `test`

**Checkpoint**: `pnpm typecheck` and `pnpm lint` run.

---

## Phase 3: User Story 1 - A working slice, verified end to end (P1) 🎯 MVP

**Goal**: the placeholder screen shows the mocked health status, verified by the same commands locally and in CI.

**Independent Test**: from a clean copy, `pnpm install` and `pnpm dev` show `ok`; `pnpm check` and `pnpm test:e2e` pass.

### Implementation

- [X] T010 [P] [US1] Define the schemas in `packages/contracts/src/health.ts` and `packages/contracts/src/errors.ts`, exported from `src/index.ts`, per data-model.md `HealthStatus.status`, `ErrorEnvelope.error.code` (codes from `docs/system-design.md` §4), `ErrorEnvelope.error.message`, `ErrorEnvelope.error.requestId` and `ErrorEnvelope.error.details`
- [X] T011 [US1] Implement the mock per [contracts/health-api.md](contracts/health-api.md) and research R3: `packages/mock-api/src/handlers.ts`, `src/browser.ts` (`startWorker()`; unhandled `/api` requests error, others pass through) and `src/node.ts` (`server`)
- [X] T012 [US1] Generate `apps/web/public/mockServiceWorker.js` with `msw init`, unedited
- [X] T013 [P] [US1] Implement the API client in `apps/web/src/shared/api/client.ts` and `index.ts`: the only `fetch` call, URL built from `window.location.origin` and `/api`, response validated with a contract schema, one `ApiError` as in data-model.md "Placeholder screen states"
- [X] T014 [US1] Implement `apps/web/src/features/health/` (`index.ts`, `queryKeys.ts`, `useHealth.ts`, `HealthScreen.tsx`) with the loading, success and error views of data-model.md "Placeholder screen states"; semantic HTML, layout classes only, no colours, `style` props or raw controls
- [X] T015 [US1] Compose the app in `apps/web/src/app/App.tsx`, `providers.tsx` (QueryClient with `retry: false`), `startMocks.ts` (dynamic `import('@inventory/mock-api/browser')` only when `VITE_API_MODE=mock`) and `apps/web/src/main.tsx` (await `startMocks` before rendering; show an error message if it fails)

### Tests

- [X] T016 [P] [US1] Write the contract test `packages/mock-api/test/health.contract.test.ts`: the mocked 200 matches `HealthStatus`; name it as simulated
- [X] T017 [P] [US1] Write `apps/web/test/setup.ts` (the only web test file importing `@inventory/mock-api/node`; start, reset, close) and `apps/web/test/health.test.tsx`: loading, success, non-2xx with and without an envelope, and a 200 that breaks the contract showing no response data
- [X] T018 [US1] Create `playwright.config.ts` (Chromium only; web server builds and previews the app on a strict port; trace kept on failure) and `apps/web/e2e/health.spec.ts` showing `ok` from the production build
- [X] T019 [US1] Add `apps/web/e2e/a11y.spec.ts` using `@axe-core/playwright` with WCAG 2.0, 2.1 and 2.2 A and AA tags, requiring zero violations

### Commands and CI

- [X] T020 [US1] Add the `check` (`typecheck`, `lint`, `test`; extended in US2) and `test:e2e` scripts to `package.json`, then run `pnpm install`, `pnpm build`, `pnpm check` and `pnpm test:e2e` until they pass
- [X] T021 [US1] Create `.github/workflows/ci.yml` per [contracts/ci-and-protection.md](contracts/ci-and-protection.md): one job `ci`, on pull requests and pushes to `main`, read-only token, actions pinned to the SHAs of the versions in research R10, install dependencies and Chromium, `pnpm check`, `pnpm test:e2e`, upload traces and report on failure
- [X] T022 [US1] Update the Commands section of `CLAUDE.md` to describe the commands as built, the Node version and `pnpm exec playwright install chromium`
- [X] T023 [US1] Validate quickstart §1, §4 and §6: dev server shows `ok`, install fails on an unsupported Node naming the required version, production preview shows `ok`

**Checkpoint**: US1 works locally. CI is first run in US4 when the branch is pushed.

---

## Phase 4: User Story 2 - Violations are rejected (P2)

**Goal**: every check in the spec's Check Inventory is active and proven to fail.

**Independent Test**: `pnpm check:violations` reports every ID from C-01 to C-18 as rejected and leaves `git status` unchanged.

Each task that adds a check also adds its case to `quality/violations/cases.js`, so run those tasks in order.

### Runner

- [X] T024 [US2] Implement `scripts/violations.js` per research R11 and data-model.md `Violation case.check`, `.name`, `.change`, `.command`, `.expect`: require `pnpm check` to pass first; apply, run, require non-zero exit and every expected text, restore (also on error and interrupt); fail when an ID from C-01 to C-18 has no case. Create an empty `quality/violations/cases.js`, add the `check:violations` script to `package.json`

### Checks and cases

- [X] T025 [US2] Add cases C-01 (type error) and C-02 (lint error) to `quality/violations/cases.js`
- [X] T026 [US2] In `eslint.config.js` add `linterOptions.noInlineConfig`, and for web source the `better-tailwindcss` rules of research R4: `no-restricted-classes` patterns for DS-02 (values, properties, variables **and variants**) and DS-05 (primitive names of `docs/frontend-plan.md` §3.1), `no-unknown-classes` and `no-concatenated-classes`; add cases C-04 and C-06
- [X] T027 [US2] In `eslint.config.js` add `no-restricted-syntax` rules for DS-04 (`style` attribute) and DS-06 (`button`, `input`, `select`, `table` in `features/`), each message starting with its rule ID; add cases C-05 and C-07 (all four elements)
- [X] T028 [US2] Implement `scripts/checks/raw-values.js` (DS-01: raw colour, size and font values in web source, HTML and CSS, except `tokens.css`; accepts file arguments) with `scripts/tests/raw-values.test.js`; add it to `lint` and add case C-03
- [X] T029 [US2] Implement `scripts/checks/disabled-checks.js` (patterns of research R5, built from string parts so the script does not match itself; excludes only the generated worker file; accepts file arguments) with `scripts/tests/disabled-checks.test.js`; add it to `lint` and add case C-08 (lint comment and type comment)
- [X] T030 [US2] Add the skipped and focused test rules of research R5 to `eslint.config.js` (Vitest and Playwright plugins plus `skipIf`, `runIf`, `todo`, `fixme`, context `skip`), set `allowOnly: false` in `vitest.config.ts` and `forbidOnly: true` in `playwright.config.ts`; add case C-09
- [X] T031 [US2] Implement `scripts/checks/worker-file.js` (fails when `apps/web/public/mockServiceWorker.js` differs from the installed MSW copy) with `scripts/tests/worker-file.test.js`; add it to `lint`
- [X] T032 [US2] Create `.dependency-cruiser.cjs` per research R6 and `docs/frontend-plan.md` §6 (`tsPreCompilationDeps`, unresolvable imports fail, one named rule per check), add the `arch` script, and add cases C-10, C-11, C-12, C-13 (other file, and each allowed file importing the other's entry), C-15 (both directions) and C-16
- [X] T033 [US2] In `eslint.config.js` restrict network calls outside `apps/web/src/shared/api` as listed in research R6; add case C-14
- [X] T034 [US2] Add case C-17 (a failing unit test, contract test and component test)
- [X] T035 [US2] Create `quality/ac-pending.json` with the 30 non-deferred IDs and implement `scripts/checks/ac-coverage.js` per research R7 and data-model.md "Acceptance pending list" (search only test files under `apps/` and `packages/`; report covered, pending and deferred counts), with `scripts/tests/ac-coverage.test.js`; add the `check:ac` script and case C-18 (every violation in the inventory row)
- [X] T036 [US2] Set `check` in `package.json` to run `typecheck`, `lint`, `arch`, `test`, `check:ac`; run `pnpm check` and `pnpm check:violations` until both pass; add the `pnpm check:violations` step to `.github/workflows/ci.yml` and the command to `CLAUDE.md`
- [X] T037 [US2] Show C-19 (screen no longer shows the status) and C-20 (accessibility defect) failing under `pnpm test:e2e`, revert both, and record command, output summary and date in `specs/001-phase-1-guardrails/evidence.md`

**Checkpoint**: US1 and US2 pass. This is the definition of done for everything that runs locally.

---

## Phase 5: User Story 3 - Agents get guidance and fast feedback (P3)

**Goal**: agents receive the rules, per-edit lint results and a finish gate.

**Independent Test**: the steps in quickstart §5.

- [X] T038 [P] [US3] Create `.claude/skills/design-system/SKILL.md` per [contracts/hooks.md](contracts/hooks.md): triggers on UI work, points to `docs/design-system/rules.md` and its linked files, copies no rule
- [X] T039 [US3] Create `.claude/hooks/with-node.sh` (select the `.nvmrc` Node version, fail with a message and exit 2 if it cannot) per research R9
- [X] T040 [US3] Create `.claude/hooks/lint-edited.js` per contracts/hooks.md "After an edit": ESLint plus the raw-values and disabled-checks scripts on the edited file only
- [X] T041 [US3] Create `.claude/hooks/check-on-stop.js` per contracts/hooks.md "On finish", honouring `stop_hook_active`
- [X] T042 [US3] Add `scripts/tests/hooks.test.js` feeding sample hook JSON to both scripts and asserting exit codes and output for each row of contracts/hooks.md that needs no full `pnpm check` run
- [X] T043 [US3] Create `.claude/settings.json` with `PostToolUse` (matcher `Edit|Write`, timeout 60) and `Stop` (timeout 300) running the scripts through `with-node.sh` with `$CLAUDE_PROJECT_DIR`
- [ ] T044 [US3] In a new Claude Code session run quickstart §5: show C-21 and C-22, time the edit feedback (limit 15 seconds), confirm whether the Stop `systemMessage` is visible, and record results in `specs/001-phase-1-guardrails/evidence.md`

**Checkpoint**: US3 works without affecting US1 and US2.

---

## Phase 6: User Story 4 - The owner controls changes to the guardrails (P4)

**Goal**: protected paths are named, every pull request records the same things, and `main` rejects failing changes.

**Independent Test**: a pull request that changes a protected path while a check fails cannot be merged.

- [X] T045 [P] [US4] Create `.github/CODEOWNERS` with the paths in contracts/ci-and-protection.md, owned by the repository owner's account (from the `origin` remote)
- [X] T046 [P] [US4] Create `.github/pull_request_template.md` with the sections in contracts/ci-and-protection.md
- [X] T047 [P] [US4] Update `docs/design-system/rules.md`: mark which rules a check enforces now and which rely on review
- [X] T048 [P] [US4] Update `docs/frontend-plan.md`: §3.6 personal account limits and §6 pending list
- [X] T049 [P] [US4] Update `docs/system-design.md`: package names in §6 and `check:violations` in §7
- [ ] T050 [US4] **Ask the owner first**, then push `phase-1-guardrails` and open the pull request using the template, with `evidence.md` summarised; confirm `ci` passes within 10 minutes and fix any CI-only failure (including pnpm 12 with `pnpm/action-setup`)
- [ ] T051 [US4] **Ask the owner first**, then protect `main` with `gh api` using the settings in contracts/ci-and-protection.md, and read the settings back to verify them
- [ ] T052 [US4] **Ask the owner first**, then open a throwaway pull request with a failing check, confirm the merge is blocked (C-23), record the link in `specs/001-phase-1-guardrails/evidence.md`, and close it unmerged

---

## Phase 7: Polish

- [X] T053 Run `pnpm check` and `pnpm test:e2e` three times in a row with no intermittent failure (SC-002) and record it in `specs/001-phase-1-guardrails/evidence.md`
- [ ] T054 Run the whole of `specs/001-phase-1-guardrails/quickstart.md` from a clean clone and fix any gap
- [ ] T055 Confirm SC-006 (no business rules, business screens or design-system components) and that `CLAUDE.md` commands match `package.json`; commit the final evidence and, after the owner confirms, push it to the pull request

---

## Dependencies

```text
Setup → Foundational → US1 → US2 → US3 → US4 → Polish
                               └──────────→ US4 (T045–T049 only need US2)
```

| Story | Needs | Why |
|---|---|---|
| US1 | Foundational | |
| US2 | US1 | Checks need real code to run against |
| US3 | US2 | Hooks run the finished checks |
| US4 | US2; T050 onwards also US3 | The pull request carries all the work |

Within a story, tasks run in ID order unless marked [P]. T024–T036 share `quality/violations/cases.js`, `eslint.config.js` or `package.json`, so they are sequential.

## Parallel examples

| Story | Can run together |
|---|---|
| Setup | T003, T004, T005 |
| Foundational | T007, T008 |
| US1 | T010 with T013; then T016, T017 |
| US2 | None: shared files |
| US3 | T038 with T039–T041 |
| US4 | T045–T049 |

## Implementation strategy

1. **MVP**: Setup, Foundational and US1. Stop and check that the slice runs.
2. **Definition of done**: add US2, so every local check is proven.
3. Add US3, then US4. Hooks come late because they act on the session that builds them.
4. Commit after each phase. Push and change repository settings only after the owner confirms.
