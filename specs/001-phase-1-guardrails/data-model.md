# Data Model: Phase 1 Guardrails

This phase adds no domain entities and stores no data.

## HealthStatus

Response of the health route, defined in `packages/contracts`.

| Field | Type | Rule |
|---|---|---|
| `status` | literal `"ok"` | Required; no default |

## ErrorEnvelope

Shared error format of system design §4.

| Field | Type | Rule |
|---|---|---|
| `error.code` | one of the codes in system design §4 | Required |
| `error.message` | string | Required |
| `error.requestId` | string | Required |
| `error.details` | array | Optional |

## Placeholder screen states

| State | Entered when | Shows |
|---|---|---|
| Loading | Request in progress | Loading text |
| Success | 200 and the body matches `HealthStatus` | The returned status |
| Error | Network failure, non-2xx, or a body that breaks the contract | Error text; no response data |

The client reports one `ApiError` type: HTTP status, plus the envelope code when the body matches `ErrorEnvelope`.

## Acceptance pending list

`quality/ac-pending.json`: an array of criterion IDs.

| Rule | Failure |
|---|---|
| Each ID exists in the acceptance tests | Unknown ID |
| No ID is deferred (10, 11, 12, 33) | Deferred ID |
| IDs are unique | Repeated ID |
| No test name starts with a listed ID | Stale entry |

Every non-deferred ID is either listed or starts a test name. A test name never starts with a deferred ID. Initial content: 30 IDs (AC-01 to AC-34 without the deferred four).

## Violation case

| Field | Meaning |
|---|---|
| `check` | Inventory ID, C-01 to C-18 |
| `name` | What is violated |
| `change` | Files to add or edit, restored afterwards |
| `command` | Command that must fail |
| `expect` | List of texts the output must contain: rule and file for each violating line |
