# Contracts: Commands and Seed Files

## Commands

| Command | Needs | Success | Refusal or failure |
|---|---|---|---|
| `pnpm --filter api seed` | `DATABASE_URL`, migrated database | Exit 0; one line per store: rows received, stored, excepted | Exit 1: database not empty ("nothing was changed"), invalid seed or policy, database error |
| `pnpm --filter api db:reset` | `DATABASE_URL`, `APP_ENV=development` | Exit 0; all domain and session tables empty | Exit 1 and no change when `APP_ENV` is anything else or unset |

## Seed files (`seed/`)

| File | Content |
|---|---|
| `manifest.json` | `{ "synthetic": true, "version": "1" }`; the loader refuses without `synthetic: true` |
| `stores.json` | `stores[]` (`id`, `code`, `name`, `timezone`), `users[]` (`id`, `storeCode`, `loginIdentifier`, `displayName`, `createdAt`, `password`) |
| `inventory/<code>.csv` | Header of the domain's columns, then one line per received row |
| `action-events.json` | `storeCode`, `loginIdentifier`, `stockNumber`, `actionCode`, `note`, `createdAt`, `inStockSinceAtEvent`, `daysInStockAtEvent`, `thresholdAtEvent` |

The demo password is published (ADR-0012).
