# Implementation Plan: Phase 10 Inventory Reads

**Branch**: `phase-10-inventory-reads` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

## Summary

Add the three read routes to `inventory`, the first part of `actions`, and join them in `app/`. Design: [system design](../../docs/system-design.md) §3.5, §4; ADR-0010, 0011. Contracts: [route registry](../../packages/contracts/src/routes.ts).

## Constitution Check

| Principle | How |
|---|---|
| I, III | Values as stored; a missing one stays null |
| V, XI | Repositories are made for the session's store |
| VI | Threshold and labels from the policy |
| VII | Criteria test-first against the database |
| X, XIII | Domain rules only; each module reads its own tables; `actions` implements the port of `inventory` |
| XIV | No check disabled |

Result: pass.

## Project Structure

```text
apps/api/src/modules/inventory/application/{ports,reads}.ts, infrastructure/inventoryRepository.ts, http/routes.ts
apps/api/src/modules/actions/{index.ts, application/currentActions.ts, application/ports.ts, infrastructure/actionRepository.ts}
apps/api/src/app/{server,composition}.ts
apps/api/test/integration/{inventory,dataQuality}.test.ts, support/fixtures.ts
```

No new table, command or setting.
