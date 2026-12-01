# Implementation Plan: Phase 6 Release

**Branch**: `phase-6-release-frontend` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-phase-6-release-frontend/spec.md`

## Summary

Add a root `README.md` that takes a clean clone to the running demo with `pnpm install` and `pnpm dev`, states the prerequisites, demo accounts and limits of the mock, and links to the existing documents. Verify it from a clean clone. No code, dependency, check or deployment changes. Decisions are in [research.md](research.md).

## Technical Context

Unchanged from [Phase 4](../004-phase-4-sign-in-dashboard/plan.md). No new dependency.

**Scale/Scope**: 1 new document, 2 documents updated; outline in [contracts/readme.md](contracts/readme.md)

## Constitution Check

| Principle | Status | How |
|---|---|---|
| Delivery Scope | Pass | The README says the delivery is a frontend with a mock and gives no security or integrity guarantee |
| II | Pass | The README names only the whole-data reset |
| III | Pass | Seed data is described as synthetic |
| VII | Pass | No new rule; simulated and deferred criteria are stated |
| VIII | Pass | No deployment, no new tooling |
| XIV | Pass | No UI change; no check changed |
| I, IV–VI, IX–XIII | Not touched | |

Re-checked after design: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/006-phase-6-release-frontend/
├── spec.md, plan.md, research.md, quickstart.md, evidence.md
├── contracts/readme.md    # sections and required statements
└── tasks.md
```

No `data-model.md`: the phase has no data.

### Repository

```text
README.md                  new
packages/mock-api/README.md  reset and stored data are per address (added after review)
docs/frontend-plan.md      §8: Phase 6 delivers the README; no static deployment
```

**Structure Decision**: The mock README keeps demo controls and data detail; the root README links to it.

## Changes to protected paths (`.github/CODEOWNERS`)

None.

## Complexity Tracking

No violations.
