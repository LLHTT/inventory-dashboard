# Data Model: Phase 3 Mock System

Entities, fields and constraints are in [`docs/domain/data-model.md`](../../docs/domain/data-model.md). This file adds only how the mock holds them. TypeScript names are the camel-case form of the field names.

## Where each entity lives

| Entity | Held in | Changes |
|---|---|---|
| Store, user, sync run | Seed, in memory; sync run counts calculated at load | Never |
| Raw rows | Seed, as CSV text per store | Never |
| Vehicle, import exception | Derived from raw rows by `domain` at start | Never |
| Action event | Seeded history in memory; new events in storage | Insert only |
| Activity event | Storage | Insert only |
| Session, sign-in attempts | Storage | Created and deleted; `lastSeenAt` updates |
| Demo control settings | Storage | Replaced or cleared |

The baseline snapshot is not built (spec, Key Entities).

## Mock-only fields

| Record | Fields | Rule |
|---|---|---|
| Store | `code` | `north` (store A), `harbor` (store B); named by each raw row |
| User | `passwordDigest` | SHA-256 of the demo password. Synthetic; no security meaning |
| Session | `id`, `userId`, `storeId`, `csrfToken`, `lastSeenAt` | Expires 8 hours of elapsed time after `lastSeenAt` |
| Sign-in attempts | `loginIdentifier`, times | Sixth attempt within 15 minutes is refused; refused attempts are not counted |
| Seed | `version`, `synthetic: true` | A stored version that differs asks for a reset |

## Raw rows

One CSV line per vehicle, with these columns in order:

`store_code,stock_number,vin,make,model,model_year,inventory_type,source_status,in_stock_since,list_price`

## Storage keys

All start with `inventory-mock:`.

| Key | Value |
|---|---|
| `version` | Seed version |
| `current-session` | Session ID, absent when signed out |
| `session:<id>` | Session |
| `attempts:<identifier>` | Attempt times |
| `action:<eventId>` | Action event |
| `activity:<eventId>` | Activity event |
| `controls` | Forced delay and error |

## Derived values

| Value | Definition | Owner |
|---|---|---|
| Store date | BR-05 | `domain/shared` |
| Status, VIN flag, data-quality codes, normalised values | BR-01–03, BR-13–14, BR-23, BR-26–27; at load, using the sync run's store date | `domain/inventory` |
| Days in stock, aging flag, aging start date | BR-04, BR-06–09; at read time | `domain/inventory` |
| Filters and order | BR-29, BR-31; ties by vehicle ID | `domain/inventory` |
| KPIs | Aggregate, then `deriveKpis` (BR-33–36, BR-38) | `domain/inventory` |
| Current action, previous stay | AR-04, AR-05; ties by event time, then ID | `domain/actions` |
| Whether an action can be logged | AR-02; takes the aging flag as input, so `actions` does not import `inventory` | `domain/actions` |
| List rows with current action | AR-11; composed by the mock | `packages/mock-api` |

## Seed

| Store | Time zone | Manager | Listed vehicles |
|---|---|---|---|
| A, "Northside Motors" | `America/New_York` | `manager.a` | More than 50 |
| B, "Harbor Auto" | `America/Los_Angeles` | `manager.b` | Under 50 |

Names are invented. The sync run finishes at `2026-11-27T17:00:00Z`. The cases of FR-021 are listed with their rows in the seed source and asserted by a test (SC-004).
