# Data Model

Logical model. No database technology is chosen. Behaviour is in `business-rules.md`.

- All instants are stored in UTC. All "date" fields are store-local calendar dates.
- Every entity except `store` carries `store_id` (BR-40).
- Days in stock, aging flag, aging start date and current action are derived, not stored on `vehicle`.

## Relationships

- `store` 1-n `user`, `vehicle`
- `store` 1-1 `sync_run`, `baseline_snapshot` (MVP, seed load only)
- `sync_run` 1-n `import_exception`
- `vehicle` 1-n `action_event`
- `user` 1-n `action_event`, `activity_event`

## store [MVP]
| Field | Required | Notes |
|---|---|---|
| id | yes | Primary key. |
| name | yes | |
| timezone | yes | Named time zone. |

## user [MVP]
| Field | Required | Notes |
|---|---|---|
| id | yes | Primary key. |
| store_id | yes | Exactly one store. |
| login_identifier | yes | Unique. |
| credential | yes | Form depends on login method (OQ-20). Never stored as plain text. |
| display_name | yes | Shown in action history. |
| created_at | yes | Used as the invited date. |

## vehicle [MVP]
One record per received vehicle row.

| Field | Required | Notes |
|---|---|---|
| id | yes | Surrogate primary key. The only internal identity (BR-12). |
| store_id | yes | |
| vin | no | As received. Not unique. Not a key. |
| vin_flag | yes | `valid`, `missing`, `invalid`, `duplicate`. BR-13, BR-14. |
| stock_number | no | Display only. |
| make | no | |
| model | no | |
| model_year | no | Display only. Null if missing or unreadable (BR-23). |
| inventory_type | no | `new`, `used`, `cpo`, `demo`, `wholesale`. Null if missing or unrecognised (BR-23). |
| source_status | no | As received. |
| status | no | `in_stock`, `in_transit`, `sold`. BR-01, BR-03. |
| in_stock_since | no | Date. Null if missing or invalid. |
| list_price | no | Null if missing or invalid. |
| raw_row | yes | Received row, unmodified. |
| dq_codes | yes | Set of BR-23 codes. May be empty. May be derived instead of stored. |

Constraints:
- No uniqueness constraint on `vin`.
- The application never changes or deletes vehicle records.

## action_event [MVP]
| Field | Required | Notes |
|---|---|---|
| id | yes | Primary key. |
| store_id | yes | Equals the vehicle's and the user's store. |
| vehicle_id | yes | References `vehicle.id`. Never VIN. |
| user_id | yes | From the session. Seed events name a seeded user. |
| action_code | yes | Code in config. See `actions.md`. |
| note | no | Free text. |
| created_at | yes | Set by the server. The seed loader may set a past value (BR-21). |
| in_stock_since_at_event | yes | Copy at write time. |
| days_in_stock_at_event | yes | Value at write time. |
| threshold_at_event | yes | Value at write time. |
| idempotency_key | no | Names the submission that created the event. Unique per user. |

Constraints: insert and read only. No update. No delete. Exception: development reset (BR-22). Order by `created_at`, with a deterministic tie-break.

## sync_run [MVP]
| Field | Required | Notes |
|---|---|---|
| id | yes | Primary key. |
| store_id | yes | |
| finished_at | yes | Shown as "last synced at". |
| rows_received | yes | |
| rows_stored | yes | Rows written as vehicle records. |
| rows_excepted | yes | Rows written as import exceptions. |

Constraint: `rows_received = rows_stored + rows_excepted`.

## import_exception [MVP]
| Field | Required | Notes |
|---|---|---|
| id | yes | Primary key. |
| store_id | yes | The run's store. |
| sync_run_id | yes | |
| raw_row | yes | Unmodified. |
| reason | yes | `UNPARSEABLE_ROW`, `STORE_MISMATCH`. |

## baseline_snapshot [MVP]
The t0 values. See `metrics.md`.

| Field | Required | Notes |
|---|---|---|
| store_id | yes | Unique: one per store. |
| taken_at | yes | Time of the seed load. |
| threshold | yes | Threshold used. |
| aging_count | yes | |
| aging_value | yes | Sum of valid list prices of aging vehicles. |

Constraint: written once. Never updated by the application.

## activity_event [MVP]
| Field | Required | Notes |
|---|---|---|
| id | yes | Primary key. |
| store_id | yes | |
| user_id | yes | |
| type | yes | `login`, `dashboard_view`. |
| created_at | yes | |

Constraint: insert only. Exception: development reset (BR-22).

## Configuration [MVP]
| Key | Notes |
|---|---|
| aging_threshold_days | Initial 90. |
| actions | List of code, label, definition, active flag. |
| source_status_mapping | BR-01. |
| source_date_formats | BR-27. |
| currency, display_format | BR-37. |

## Later
| Item | Tag | Why later |
|---|---|---|
| Sync matching fields, repeated `sync_run` | [LATER] | BR-L05. |
| daily_snapshot | [LATER] | Trends need no storage until data changes over time. |
| price_event (vehicle, old price, new price, date, user) | [LATER] | BR-L07. Can be added without changing `action_event`. |
| Cost, holdback, margin fields | [LATER] | BR-L08. Can be added to `vehicle`. |
| trim, body style, engine | [LATER] | Not needed by any core requirement. |
| dealer_group | [LATER] | Only needed for group rollups. |
| role | [LATER] | One role exists. |
| Action completion record | [LATER] | Follow-through window undefined. Must be a new event, not an update. |
| Feedback record | [LATER] | Disagreement rate is not in the scorecard. |
