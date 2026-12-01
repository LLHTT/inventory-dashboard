# Implementation Plan: Phase 4 Sign-in and Dashboard

**Branch**: `phase-4-sign-in-dashboard` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/004-phase-4-sign-in-dashboard/spec.md`

## Summary

Replace the placeholder screen with sign-in and the dashboard. React Router holds the screens and the filter state, TanStack Query holds server data, and `shared/api` stays the only network access. Three features (`auth`, `inventory`, `data-quality`) are composed by `app/`. Ending a session replaces the whole query cache. No domain rule or mock behaviour changes. Contract checks were added after review: locales, currency codes and time zones must be readable by the formatter. Decisions are in [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), Node 22

**Primary Dependencies**: React 19, TanStack Query 5, Tailwind v4, existing project components; **new: `react-router` 8.5.3** (named in system design §6)

**Storage**: None in the app. The mock keeps its data in browser storage

**Testing**: Vitest + React Testing Library + MSW (mock); Playwright with axe on the production build; visual tests in the pinned container

**Target Platform**: Current desktop browsers; 768px and wider verified

**Project Type**: Single-page web app in a pnpm workspace

**Performance Goals**: None set (OQ-25). One page of 50 rows at a time

**Constraints**: CI job limit of 10 minutes (the last run took about 5.5); no calls to other hosts

**Scale/Scope**: 3 screens (sign-in, dashboard, not found) plus the gallery; 3 features

## Constitution Check

| Principle | Status | How |
|---|---|---|
| Delivery Scope, IX | Pass | Web app only; contracts, domain and mock behaviour unchanged. React Router is part of the approved stack, so no new ADR |
| III | Pass | Formatters take `null` through to "no value"; nothing is defaulted |
| IV | Pass | The panel renders every entry received |
| V, XI | Pass | One guarded route table; the cache is replaced when a session ends; the app sends no store ID |
| VI | Pass | Currency, locale and labels come from responses; no threshold or action literal |
| VII | Pass | Ten criteria gain tests labelled simulated |
| VIII | Pass | No vehicle screen, action or [LATER] item |
| X | Pass | The app computes no business rule |
| XII | Pass | Features import only `shared/` and contracts; `app/` imports their entries; each owns its query keys; only `shared/api` calls `fetch` |
| XIV | Pass | Existing components only; checks extended, none weakened |
| I, II, XIII | Not touched | |

Re-checked after design: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/004-phase-4-sign-in-dashboard/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/ui.md        # screens, address parameters, accessible names, checks
└── tasks.md
```

### Source Code (repository root)

```text
apps/web/src/
  app/
    App.tsx              router and session boundary
    routes.tsx           the route table: public and protected screens
    session.tsx          query client per session; ends it; listens to other tabs
    RequireAuth.tsx
    LoginRoute.tsx       composes auth; decides where to go next
    DashboardPage.tsx    composes auth, inventory, data-quality
    NotFoundPage.tsx
    nextAddress.ts       accepts only addresses of this app
    gallery/             unchanged
  shared/
    api/                 client.ts: GET, POST, token in memory, unauthenticated signal
    config/              useConfig and its query key
    format/              money, number, percent, date-time
    query/               refresh options shared by dashboard queries
    design-system/       unchanged
  features/
    auth/                index, queryKeys, LoginForm, useMe, useLogin, useLogout
    inventory/           index, queryKeys, useInventorySearch, useInventory, useFacets,
                         FilterBar, KpiBar, InventoryTable, SyncStatus
    data-quality/        index, queryKeys, useDataQuality, DqPanel
    health/              removed
apps/web/test/           screen tests per story; setup.ts also exports the mock controls
apps/web/e2e/            journeys, a11y, keyboard, fonts, mock-controls, visual
scripts/                 violations.js (required IDs to C-42), checks/ac-coverage.js (simulated list)
quality/                 ac-pending.json, violations/cases.js
```

**Structure Decision**: The folders of system design §6. `shared/query` is added so that the three features share one definition of the refresh rule.

## Changes to protected paths (`.github/CODEOWNERS`)

| Path | Change |
|---|---|
| `scripts/violations.js` | Required check IDs extend to C-42 |
| `scripts/checks/ac-coverage.js` | The ten new criteria must say "(simulated)" |
| `quality/ac-pending.json` | Ten IDs removed |
| `quality/violations/cases.js` | C-10, C-11, C-32 retargeted; C-39 to C-42 added |
| `apps/web/e2e/__screenshots__/` | Placeholder images deleted; dashboard images added. Gallery images unchanged |
| `package.json` (web) | `react-router` added |

## Complexity Tracking

No violations.
