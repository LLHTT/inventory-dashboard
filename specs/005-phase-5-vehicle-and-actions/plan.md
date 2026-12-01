# Implementation Plan: Phase 5 Vehicle and Actions

**Branch**: `phase-5-vehicle-and-actions` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-phase-5-vehicle-and-actions/spec.md`

## Summary

Add the vehicle screen at `/vehicles/:id`: detail, history and the action form, in a new `vehicle` feature composed by `app/`. Both routes and their rules already exist in the contracts, domain and mock, which do not change. The inventory table links to the screen through a new `TextLink` component, and `app/` refreshes the inventory after a save. Decisions are in [research.md](research.md).

## Technical Context

Unchanged from [Phase 4](../004-phase-4-sign-in-dashboard/plan.md), with no new dependency.

**Scale/Scope**: 1 new screen, 1 new feature, 1 new component; routes `vehicle` and `logAction` of [`routes.ts`](../../packages/contracts/src/routes.ts)

## Constitution Check

| Principle | Status | How |
|---|---|---|
| Delivery Scope, IX | Pass | Web app only; contracts, domain and mock behaviour unchanged |
| I, III | Pass | Received dates and flags are formatted only; `null` shows as "no value" |
| II | Pass | The only write is the add route; no edit or delete control |
| IV | Pass | Received status and VIN marks shown; sold history stays stored (A-03) |
| V, XI | Pass | Guarded route; the app sends no store ID; other store gives not found |
| VI | Pass | Action list and definitions come from `GET /config` |
| VII | Pass | The last seven pending criteria gain tests labelled simulated |
| VIII | Pass | No idempotency key, conflict handling or sold-history UI |
| X | Pass | `canLogAction`, current action and previous stay are used as received |
| XII | Pass | `vehicle` imports only `shared/` and contracts; link target and refresh come from `app/` |
| XIV | Pass | One new component with docs, gallery and test; no check weakened (C-18 keeps its violations) |
| XIII | Not touched | |

Re-checked after design: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/005-phase-5-vehicle-and-actions/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/ui.md        # screen, text, accessible names, checks
└── tasks.md
```

### Source Code (repository root)

Only changes to the structure of [system design §6](../../docs/system-design.md) are listed.

```text
apps/web/src/
  app/
    VehiclePage.tsx      new: composes auth and vehicle; back link; wires onActionLogged
    useSignOutRedirect.ts new: shared by both signed-in screens
    routes.tsx           adds /vehicles/:id under RequireAuth
    DashboardPage.tsx    passes the vehicle link to the inventory section
    gallery/             adds TextLink
  features/
    vehicle/             new: index, queryKeys, useVehicle, useLogAction,
                         VehicleSection, VehicleDetails, ActionHistory, ActionForm
    inventory/           stock number links; exports useRefreshInventory
  shared/
    vehicle/             new: status, VIN mark and type labels used by two features
    format/              adds a date without time
    config/              exports a refresh for a retired action
    design-system/ui/    adds TextLink
apps/web/test/           vehicle, actionForm, journey of the callback; ui/TextLink
apps/web/e2e/            journeys J1, J2, J4; vehicle cases in a11y, keyboard, layout
docs/                    system-design, frontend-plan §3.4, design-system
```

**Structure Decision**: The vehicle screen component of system design §6 (`VehiclePage`) lives in `app/` as the composition, with its content in the feature, as `DashboardPage` does.

## Changes to protected paths (`.github/CODEOWNERS`)

| Path | Change |
|---|---|
| `scripts/violations.js` | Required check IDs extend to C-45 |
| `scripts/checks/ac-coverage.js` | The seven criteria must say "(simulated)" |
| `quality/ac-pending.json` | Emptied |
| `quality/violations/cases.js` | C-43 to C-45 added; C-18 rewritten to work with an empty list; C-32 expectations checked |
| `apps/web/e2e/__screenshots__/` | Four images rewritten: dashboard (links) and gallery (TextLink) |
| `.github/workflows/ci.yml` | Added after the first CI run was cancelled at 10 minutes: violation proofs split into two jobs; `ci` collects the results |

## Complexity Tracking

No violations.
