# Implementation Plan: Phase 8 Database and Seed

**Branch**: `phase-8-database-seed` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

## Summary

Add the schema and migrations, the `seed/` files, the `auth` password hasher, the `inventory` import functions and the `seed` module with its loader and reset commands. No route changes. Design: [system design](../../docs/system-design.md) §3.3, §4, §7 and [ADR-0005](../../docs/adr/0005-seed-and-reset.md).

## Technical Context

TypeScript on Node 22, Drizzle ORM and Kit, `pg`, PostgreSQL 16, Zod, Vitest. No new dependency. Database tests run serially against `inventory_test`.

## Constitution Check

| Principle | How |
|---|---|
| I, III | `in_stock_since` and every attribute come from the row through the domain classifier; nothing is defaulted |
| II | Triggers refuse update and delete of the log tables; the reset is the stated exception |
| IV | Every line becomes a vehicle or an import exception; counts are constrained |
| V, XI | Composite keys reject cross-store links; only `seed`, a command, writes all stores |
| VI | Policy is read and validated from `config/app.config.json` |
| VII | AC-10, 11, 12, 33 test-first against the database |
| X, XIII | Rules stay in `packages/domain`; `seed` reaches them through the `inventory` entry; one schema file per owner |
| XIV | No check disabled. The coverage check is tightened |

Result: pass, before and after design.

## Project Structure

```text
apps/api/src/
  shared/config/policy.ts        read and validate the policy file
  shared/db/schema/              auth.ts, inventory.ts, actions.ts, activity.ts, index.ts
  shared/db/migrations/          0000 tables (generated), 0001 append-only triggers (custom)
  modules/auth/                  index.ts, infrastructure/scryptPasswordHasher.ts, application/ports.ts
  modules/inventory/             index.ts, application/importRows.ts
  modules/seed/                  index.ts, application/{loadSeed,resetDatabase,ports}.ts,
                                 infrastructure/{seedFiles,seedStore,databaseReset}.ts
  cli/                           seed.ts, reset.ts
apps/api/test/integration/       schema, appendOnly, loadSeed, reset
packages/mock-api/test/          seedParity.test.ts
seed/                            manifest.json, stores.json, inventory/<store>.csv, action-events.json
scripts/checks/ac-coverage.js    DEFERRED becomes BACKEND_ONLY
```

## Physical model

Columns follow the [data model](../../docs/domain/data-model.md). Additions:

| Item | Choice |
|---|---|
| Composite keys | `vehicle(id, store_id)`, `user(id, store_id)`, `sync_run(id, store_id)` unique; referenced by `action_event`, `activity_event`, `import_exception` |
| Text enums | `CHECK` constraints, not database enum types |
| `raw_row` | `jsonb` holding the received line as one string |
| Types | `date` read as text; `numeric` without a fixed scale; `timestamptz` |
| Indexes | Those of ADR-0011 |
| `session` | `sid` text key, `sess` jsonb, `expires_at` |

## Complexity Tracking

None.
