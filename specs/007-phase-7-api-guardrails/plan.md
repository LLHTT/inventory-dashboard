# Implementation Plan: Phase 7 API Guardrails

**Branch**: `phase-7-api-guardrails` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/007-phase-7-api-guardrails/spec.md`

## Summary

First shorten the violation proof (narrowed test cases, three CI parts), in their own commits. Then add `apps/api` with one route, `GET /api/health`, the Compose database, Drizzle migration tooling, `pnpm test:api`, a CI database job, the backend architecture rules and backend coverage tracking, each with a violation case. Decisions are in [research.md](research.md); commands, health behaviour and checks in [contracts/checks.md](contracts/checks.md).

## Technical Context

Structure and stack: [system design](../../docs/system-design.md) §2, §4, §7. Frontend context unchanged from [Phase 4](../004-phase-4-sign-in-dashboard/plan.md).

**Language/Version**: TypeScript 6.0.3, Node 22

**New dependencies** (pinned, in `apps/api/package.json`):

| Package | Version | Kind | Use |
|---|---|---|---|
| `fastify` | 5.12.8 | runtime | HTTP server and logger |
| `drizzle-orm` | 0.45.4 | runtime | Database access and migration apply |
| `pg` | 8.23.1 | runtime | PostgreSQL driver |
| `tsx` | 4.23.15 | runtime | Runs the API and CLI from source |
| `zod` | 4.6.7 | runtime | Settings validation; version already locked |
| `drizzle-kit` | 0.31.11 | development | Generates migrations |
| `@types/pg` | 8.23.1 | development | Types |

Also the workspace packages `@inventory/contracts` and `@inventory/domain`. No code imports the domain yet; the dependency lets rule C-54 and its case resolve the entry points.

**Container image**: `postgres:16.16-alpine`, pinned by digest.

All are free and open source.

**Storage**: PostgreSQL 16, databases `inventory` and `inventory_test`; no table yet

**Testing**: Vitest; `pnpm test` (no database), `pnpm test:api` (database)

**Constraints**: `pnpm check` runs without Docker; each CI job under 8 minutes, timeout 10

## Constitution Check

| Principle | Status | How |
|---|---|---|
| Delivery Scope | Pass | Backend part of Phase 7 only; the web app stays on the mock |
| III, IV | Not touched | No data |
| V, XI | Pass | The only route is health, open by design; no store data. Rules limit database access to the data layer |
| VII | Pass | No criterion claimed; backend coverage tracked separately |
| VIII | Pass | Nothing beyond the Phase 7 row; no empty modules |
| IX | Pass | Stack of ADR-0001; no extra service |
| X | Pass | Layer and domain entry rules are checks |
| XII | Pass | Web may not import the backend |
| XIII | Pass | Module entry, direction, table and seed rules are checks |
| XIV | Pass | No UI change; no check weakened. Narrowed cases still require the expected failure |
| I, II, VI | Not touched | |

Re-checked after design: unchanged.

## Project Structure

### Documentation (this feature)

```text
specs/007-phase-7-api-guardrails/
├── spec.md, plan.md, research.md, quickstart.md, tasks.md, evidence.md
└── contracts/checks.md
```

No `data-model.md`: the phase has no data.

### Repository

```text
apps/api/
  package.json, tsconfig.json, drizzle.config.ts
  src/app/            server.ts, health.ts, main.ts
  src/shared/config/  settings.ts
  src/shared/db/      client.ts, migrate.ts, schema/index.ts (empty), migrations/
  src/cli/            migrate.ts
  test/unit/          settings, health failure
  test/integration/   health, migrate; globalSetup.ts
docker-compose.yml, docker/db-init.sql, .env.example     new
vitest.api.config.ts, quality/ac-pending-api.json        new
scripts/lib/commands.js, scripts/tests/commands.test.js  new
```

**Structure Decision**: system design §7, holding only what the slice uses.

## Changes to protected paths (`.github/CODEOWNERS`)

| Path | Change |
|---|---|
| `scripts/violations.js`, `scripts/lib/commands.js`, `scripts/tests/commands.test.js` | Accept narrowed test commands and `pnpm test:api`; require cases up to C-55 |
| `quality/violations/cases.js` | Narrow 11 cases; extend C-01 and C-17 to the backend; add C-46 to C-55 |
| `quality/ac-pending-api.json` | New: the 31 backend criteria |
| `scripts/checks/ac-coverage.js`, `scripts/tests/ac-coverage.test.js` | Track backend criteria |
| `.github/workflows/ci.yml` | Three violation parts; `api` job; database in violation jobs; `ci` requires `api` |
| `.github/CODEOWNERS` | Add Compose, database, migration and backend test configuration |
| `.dependency-cruiser.cjs` | Rules C-47 to C-54 |
| `package.json` | Script `test:api` |
| `apps/api/package.json`, `packages/domain/package.json` | New package; three domain entry points |
| `tsconfig.json`, `apps/api/tsconfig.json` | Include the new configuration and package |
| `vitest.config.ts`, `vitest.api.config.ts` | Backend unit tests; database test run |

Not protected but notable: `pnpm-workspace.yaml` (`allowBuilds`, only if the install asks for it), `pnpm-lock.yaml`.

## Order

1. Violation time changes, two commits. Push and record CI times (needs the gate's approval).
2. Backend slice.
3. Architecture rules and coverage tracking, each with its case.
4. CI database job, documents.

## Complexity Tracking

No violations.
