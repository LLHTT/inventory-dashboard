# Business Rules

- Tags: [MVP] build now. [LATER] do not build.
- `OQ-nn` marks a temporary assumption. See `open-questions.md`.
- `AC-nn` is the verifying test in `acceptance-tests.md`.
- IDs are stable from the first commit: never renumber or reuse. Retire with a "RETIRED: <reason>" stub.

## Status and aging

| ID | Tag | Rule | Ref |
|---|---|---|---|
| BR-01 | [MVP] | Map source status to status: available, in reconditioning, on hold -> `in_stock`. in transit -> `in_transit`. sold pending delivery, sold, wholesaled -> `sold`. | OQ-01, AC-06 |
| BR-02 | [MVP] | Keep the received value in `source_status`. | AC-06 |
| BR-03 | [MVP] | An unrecognised or missing source status gives null status and a DQ exception. The vehicle does not age. | AC-07 |
| BR-04 | [MVP] | `days_in_stock` = store-local current date minus `in_stock_since`, in calendar days. The entry date is day 0. | AC-02 |
| BR-05 | [MVP] | One single function computes `days_in_stock`, using `store.timezone`. All callers use it. A source timestamp converts to a date in that zone. A date-only value is already a store-local date. | OQ-02, AC-03 |
| BR-06 | [MVP] | A vehicle is aging only if status is `in_stock` AND `in_stock_since` is valid AND `days_in_stock > threshold`. With threshold 90, day 90 is not aging and day 91 is. | AC-01, AC-04 |
| BR-07 | [MVP] | The threshold is one configured value for all stores and inventory types. | OQ-03, AC-05 |
| BR-08 | [MVP] | `aging_start_date` = `in_stock_since` + threshold + 1 day. | AC-02 |
| BR-09 | [MVP] | Take `in_stock_since` from the source data as is. Never compute or adjust it. | AC-08 |

## Reset, transfer, identity

| ID | Tag | Rule | Ref |
|---|---|---|---|
| BR-10 | [MVP] | Inter-store transfer, unwound sale and buyback have no dashboard logic. BR-09 applies. Earlier action events are kept (AR-05). | AC-08 |
| BR-11 | [MVP] | The same VIN in two stores gives separate records. No data or history is shared between them. | OQ-05, AC-09 |
| BR-12 | [MVP] | `vehicle.id` is the only internal identity. VIN and stock number are attributes, never keys. | AC-31 |
| BR-13 | [MVP] | Set `vehicle.vin_flag` to the first that applies: `missing`, `invalid` (not 17 characters), `duplicate`, else `valid`. | OQ-08, AC-13 |
| BR-14 | [MVP] | `duplicate` is evaluated within one store only. Never flag, count or reveal a VIN match across stores. | AC-17 |

## Data loading

| ID | Tag | Rule | Ref |
|---|---|---|---|
| BR-15 | [MVP] | The MVP loads seed data only. One load writes one `sync_run` per store. | OQ-06, AC-14 |
| BR-16 | [MVP] | A load is all or nothing. A failed load writes no data. | AC-10 |
| BR-17 | [MVP] | Show "last synced at" (load completion time of the store's `sync_run`). Never label data as live. | AC-10 |
| BR-18 | [MVP] | The seed loader creates stores, users, vehicles, import exceptions, sync runs and baseline snapshots. | AC-14, AC-33 |
| BR-19 | [MVP] | The seed loader runs only on an empty database. Otherwise it refuses and changes nothing. No flag overrides this. | AC-11 |
| BR-20 | [MVP] | Seed data is synthetic and labelled as synthetic. | OQ-29, AC-14 |
| BR-21 | [MVP] | The seed loader may insert action events with past `created_at`, including all snapshot fields. | AC-08 |
| BR-22 | [MVP] | A separate development-only reset command empties the database. It runs only when the environment is explicitly set to development. Otherwise, including when unset, it refuses and changes nothing. It is not reachable from the application interface. | AC-12 |

### Development reload (BR-19, BR-22)
1. Run the reset command (development only).
2. Run the seed loader.

The reset command never runs as part of the loader. Command names and the environment setting are decided in system design. Document them for developers.

## Data quality

| ID | Tag | Rule | Ref |
|---|---|---|---|
| BR-23 | [MVP] | Raise the exception codes in the table below. One record can have several. | AC-13 |
| BR-24 | [MVP] | Store every received row, as a vehicle record or an import exception. | AC-14 |
| BR-43 | [MVP] | A row that names another store is stored but its content is never shown. The DQ panel shows the reason only. | AC-14 |
| BR-25 | [MVP] | The DQ panel lists every exception of the user's store with vehicle (or raw row) and code. | AC-13, AC-14 |
| BR-26 | [MVP] | An invalid value is treated as missing in calculations. The raw value is kept. A flagged VIN is still stored and shown. | AC-15 |
| BR-27 | [MVP] | Read dates only in the configured source formats. Do not guess an ambiguous date. | OQ-10, AC-15 |

| Code | Condition | Effect on aging | Ref |
|---|---|---|---|
| `MISSING_IN_STOCK_SINCE` | Null or empty. | Not counted. | AC-16 |
| `INVALID_IN_STOCK_SINCE` | Unreadable, or after the current date. | Not counted. | OQ-10 |
| `MISSING_VIN` | `vin_flag` = `missing`. | Counted if BR-06 holds. | AC-31 |
| `INVALID_VIN` | `vin_flag` = `invalid`. | Counted if BR-06 holds. | AC-31 |
| `DUPLICATE_VIN` | `vin_flag` = `duplicate`. Flag every such record in the store. | Each counted if BR-06 holds. | AC-31, AC-17 |
| `MISSING_PRICE` | List price null, zero, negative or unreadable. | Counted. Excluded from value totals. | OQ-11 |
| `UNKNOWN_STATUS` | See BR-03. | Not counted. | |
| `MISSING_MAKE_MODEL` | Make or model empty. | Counted if BR-06 holds. | OQ-12 |
| `UNKNOWN_INVENTORY_TYPE` | A received inventory type that is not one in `data-model.md`. An empty value raises nothing. | Counted if BR-06 holds. | OQ-12 |
| `INVALID_MODEL_YEAR` | A received model year that is not a four-digit whole number. An empty value raises nothing. | Counted if BR-06 holds. | OQ-12 |

Import exception (no vehicle record): row cannot be parsed, or names a store other than the run's store.

## List, filters, KPIs

| ID | Tag | Rule | Ref |
|---|---|---|---|
| BR-28 | [MVP] | The inventory list shows the `in_stock` and `in_transit` vehicles of the user's store. | AC-06 |
| BR-29 | [MVP] | Default order: aging first, then `days_in_stock` descending. Records without days come last. | AC-01 |
| BR-30 | [MVP] | Aging vehicles are shown in a prominent aging indication or section. | AC-01 |
| BR-31 | [MVP] | Filters: make, model, days in stock (min/max). Combined with AND. A days filter excludes records without days. | OQ-14, AC-18 |
| BR-32 | [MVP] | KPIs are computed from the filtered records. | AC-18 |
| BR-33 | [MVP] | KPI aging count = number of aging vehicles. | AC-19 |
| BR-34 | [MVP] | KPI aging value = sum of valid list prices of aging vehicles. Show how many aging vehicles lack a price. | AC-19 |
| BR-35 | [MVP] | KPI average days in stock = mean over `in_stock` records with a valid date. | AC-19 |
| BR-36 | [MVP] | KPI "% of lot aging" = aging count / count of `in_stock` vehicles, including those without a valid `in_stock_since`. `in_transit` is excluded. If the denominator is 0, show no value. | AC-19, AC-20 |
| BR-37 | [MVP] | One configured currency and display format per deployment. | OQ-28, AC-21 |
| BR-38 | [MVP] | Next to "% of lot aging", show the DQ count: `in_stock` vehicles in the same filtered set without a valid `in_stock_since`. These are in the denominator and cannot be in the numerator. | AC-19 |

## Access

| ID | Tag | Rule | Ref |
|---|---|---|---|
| BR-39 | [MVP] | Users log in and out. Unauthenticated requests return no data and write nothing. | OQ-20, AC-22 |
| BR-40 | [MVP] | Each user belongs to exactly one store. All reads and writes are limited to it, enforced on the server side. | AC-23 |
| BR-41 | [MVP] | One role: manager. | AC-23 |
| BR-42 | [MVP] | Seeded setup: 1 dealer group, 2 stores, 2 manager accounts, one per store. No dealer group entity. | AC-23 |

Action rules are in `actions.md`.

## Deferred rules

| ID | Tag | Rule | Why later |
|---|---|---|---|
| BR-L01 | [LATER] | 60/120-day buckets. | One threshold meets the requirement. Keep bucket logic extensible. |
| BR-L02 | [LATER] | Threshold or aging rules per store or inventory type. | No such rules are defined. |
| BR-L03 | [LATER] | Reset and transfer logic and workflow. | Rules unknown. Source supplies the date. |
| BR-L04 | [LATER] | VIN decoding (vPIC). | Source supplies attributes. |
| BR-L05 | [LATER] | Repeated sync, DMS integration, cross-sync record matching, handling of vehicles missing from a sync. | Seed data shows the core behaviour. |
| BR-L06 | [LATER] | Stale-status detection. | No detection rule exists. |
| BR-L07 | [LATER] | Price editing and price history. | Not a core requirement. |
| BR-L08 | [LATER] | Cost, holdback, margin, floor plan and depreciation calculations. | Sources say the MVP does not need them. |
| BR-L09 | [LATER] | General manager (multi-store) and read-only roles. | One role proves isolation. |
| BR-L10 | [LATER] | Sign-up, invitations, password reset, user admin. | Accounts are seeded. |
| BR-L11 | [LATER] | Group views and rollups. | Review is per store. |
| BR-L12 | [LATER] | Multi-currency and per-tenant locale. | One deployment format is enough. |
| BR-L13 | [LATER] | Time zone configuration UI. | Seed data sets `store.timezone`. |
| BR-L14 | [LATER] | UI access to the history of sold vehicles. | The data is retained, so UI can follow. |
