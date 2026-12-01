# Implementation Plan: Phase 11 Vehicle and Actions

**Branch**: `phase-11-vehicle-and-actions` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

## Summary

Add vehicle detail and `LogAction` to `actions`, the key to the table, contracts, mock and form, and the audit probe. Design: [system design](../../docs/system-design.md) §3.6, §4, §5.

## Constitution Check

| Principle | How |
|---|---|
| II | Insert and read only; no update or delete route |
| III | Snapshot values come from the stored vehicle |
| V, XI | Scoped reads; another store's ID is 404; the probe returns no data to the caller |
| VII | Criteria test-first against the database; mock and form tests labelled simulated where they cover a criterion |
| X, XIII | `actions` asks `inventory` and `auth` through their entries |
| XII, XIV | Only `shared/api` calls the network; design rules unchanged |

Result: pass.

## Project Structure

```text
packages/contracts/src/{errors,routes,vehicle}.ts        the key header and the conflict code
packages/mock-api/src/{routes/vehicle,errors}.ts          the key rule
apps/web/src/{shared/api/client.ts, features/vehicle/}    one key for each submission
apps/api/src/shared/db/{schema/actions.ts, migrations/0002_*}
apps/api/src/modules/actions/{application/{logAction,vehicleDetail,ports}.ts, infrastructure/, http/routes.ts}
apps/api/src/modules/{inventory,auth}/                    vehicle lookup, probe, display names
```

## Data

`action_event.idempotency_key` (text, null) with a unique index on `(user_id, idempotency_key)`.
