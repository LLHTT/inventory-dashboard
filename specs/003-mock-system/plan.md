# Implementation Plan: Phase 3 Mock System

**Branch**: `phase-3-mock-system` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-mock-system/spec.md`, and the owner's instruction: keep store dates fixed from the seed date, but let session expiry and the rate-limit window follow elapsed time.

## Summary

Add pure business rules to `packages/domain`, schemas and a route registry to `packages/contracts`, the policy file `config/app.config.json`, and a mock of all ten routes to `packages/mock-api`, with synthetic seed data for two stores. Two injected clocks keep aging fixed while sessions and rate limits expire ([R2](research.md)). The mock holds the session itself, because mocked cookies do not survive outside a real browser ([R1](research.md)). No screen changes. Add checks C-33 to C-38.

## Technical Context

**Language/Version**: TypeScript 6.0 on Node `^22.22.2`

**Primary Dependencies**: Zod 4.6, MSW 3.0.8. No new third-party dependency

**Storage**: Browser `localStorage` behind an interface; memory in tests ([R3](research.md))

**Testing**: Vitest 5 (unit and contract), Playwright 1.65.1 (demo controls on the production build)

**Target Platform**: Modern browsers; static production build; Node for tests

**Project Type**: pnpm monorepo, web app with a mock API

**Performance Goals**: CI result within 10 minutes (SC-007)

**Constraints**: Free tools only. `domain` has no dependencies or I/O. The app reaches the mock only at start-up. Same results on any calendar day

**Scale/Scope**: 10 routes, 9 error codes, 2 stores, 15 criteria, 6 new checks. Under 200 seed rows; no load target

## Constitution Check

*Checked before research and again after design: **pass**, no violations.*

| Principle | Result | How |
|---|---|---|
| Delivery Scope, IX | Pass | Contracts, domain and mock only; no backend or database; the mock README states it gives no guarantee |
| I | Pass | Days and aging use only the received `in_stock_since` |
| II | Pass | One key per event, written once; no edit or delete route; only the whole-data reset |
| III | Pass | Nullable fields, no schema defaults; seed filler rows are explicit synthetic data |
| IV | Pass | Every raw row is kept; every BR-23 code and import exception is listed, including unrecognised inventory types and unreadable model years |
| V, XI | Pass, simulated | Session on every protected route; store from the session only; same 404 for foreign and unknown IDs; isolation tests per route |
| VI | Pass | Threshold, actions, mappings and display values come from the policy file; no default |
| VII | Pass | Test-first for rules and isolation; 15 criteria claimed; mocked ones labelled and checked; deferred ones untouched |
| VIII | Pass | No sort choice, baseline snapshot, screen or [LATER] item |
| X | Pass | Pure `domain` with one definition per rule; enforced by C-37 |
| XII, XIV | Pass | No web feature or UI change; no check weakened (the C-18 case is retargeted, [R9](research.md)) |
| XIII | Pass | `domain` in `shared`, `inventory`, `actions`; the mock composes the list's current action (ADR-0010) |

## Project Structure

### Documentation (this feature)

```text
specs/003-mock-system/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/        api.md, config.md, mock-package.md, checks.md
├── checklists/       requirements.md
└── tasks.md          created by /speckit-tasks
```

### Source Code (repository root)

Only new (+) and changed (~) paths.

```text
config/app.config.json                      + policy
packages/contracts/src/                     ~ index.ts; + routes.ts, auth.ts, config.ts, inventory.ts, vehicle.ts, dataQuality.ts
packages/domain/src/shared/                 ~ index.ts; + date.ts, policy.ts
packages/domain/src/inventory/              ~ index.ts; + row.ts, classify.ts, aging.ts, list.ts, kpis.ts
packages/domain/src/actions/                ~ index.ts; + current.ts, canLog.ts
packages/domain/test/                       + one test file per rule file
packages/domain/{package,tsconfig}.json     ~ test folder
packages/mock-api/src/                      ~ browser.ts, node.ts, handlers.ts
packages/mock-api/src/                      + createMock.ts, storage.ts, clock.ts, config.ts, session.ts, errors.ts, controls.ts, activity.ts, data.ts, actionLog.ts
packages/mock-api/src/routes/               + auth.ts, config.ts, inventory.ts, dataQuality.ts, vehicle.ts
packages/mock-api/src/seed/                 + stores.ts, rows.ts, actions.ts, load.ts
packages/mock-api/test/                     + contract, isolation, route-table, config, seed and controls tests
packages/mock-api/{package.json,README.md}  ~ + domain dependency, demo accounts and controls
apps/web/test/setup.ts                      ~ mock.reset() after each test
apps/web/e2e/mock-controls.spec.ts          +
scripts/checks/ac-coverage.js               ~ C-36; scripts/tests/ac-coverage.test.js
scripts/violations.js                       ~ C-33 to C-38
quality/violations/cases.js                 ~ new cases; C-18 retargeted
quality/ac-pending.json                     ~ remove 15 IDs
eslint.config.js, .dependency-cruiser.cjs   ~ C-37
pnpm-lock.yaml                              ~
```

**Structure Decision**: the packages of frontend plan §5. The route registry is in `contracts` ([R4](research.md)). `apps/web/src` is unchanged.

## Build order

Rules and isolation tests are written before the code they test (FR-026). A criterion leaves the pending list in the change that adds its test.

1. Policy file, its schema and the contracts with the route registry; C-38.
2. Domain tests, then rules: store date, classification, aging, list, KPIs, current action; C-37 (AC-03, 05, 07, 15).
3. Mock core (storage, clocks, errors, controls hook). Isolation and route-table tests with the first protected route, then sign-in and sessions; C-33 to C-35.
4. Seed rows and their coverage test; configuration, inventory, facets and data-quality routes (AC-14, 17, 32).
5. Vehicle detail and action logging (AC-09, 22, 23, 24, 25, 28, 30, 34). AC-09, 22 and 23 wait because each needs vehicle detail or the write.
6. Demo controls, entry points, README, browser test of the controls.
7. C-36, violation cases, documentation, pull request.

## Documentation updates

| File | Change |
|---|---|
| `docs/system-design.md` | Remove `sort` from §3.5, the API table and §6 (FR-031); note in §1.1 how the mock holds sessions |
| `docs/adr/0009-mock-api.md` | Session held by the mock; two clocks |
| `docs/frontend-plan.md` | §5 clocks and demo controls |
| `CLAUDE.md` | Point to the mock README |

## Risks

| Risk | Mitigation |
|---|---|
| The mock, domain and seed enlarge the production bundle or slow start-up | Seed stays small; the browser test covers start-up |
| A seed case is lost when rows change | One test asserts every FR-021 case |
| A frozen date makes later tests depend on wall time by accident | Tests set both clocks; SC-005 is checked by runs with different system dates |

## Complexity Tracking

No violations to justify.
