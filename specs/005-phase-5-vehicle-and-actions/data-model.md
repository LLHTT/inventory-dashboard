# Data Model: Phase 5 Vehicle and Actions

Stored data and response shapes are unchanged: [domain data model](../../docs/domain/data-model.md), [`vehicle.ts`](../../packages/contracts/src/vehicle.ts). Only state held by the app is listed.

## Vehicle view

| State | When | Shows |
|---|---|---|
| `notFound` | The ID is not a UUID, or the answer is `NOT_FOUND` | Not-found view |
| `loading` | Vehicle or configuration is not here yet | Loading |
| `error` | Either read failed | Error with retry |
| `ready` | Both are here | Details, history, form or the reason there is none |

## Draft

| Field | Rule |
|---|---|
| `actionCode` | Empty or an offered code; required to save |
| `note` | At most `NOTE_LIMIT` characters; omitted from the request when blank |

Reset after a successful save and when the vehicle ID changes. Kept through refresh, failed read and failed save.

## Save

`idle` → `saving` → `saved` or `notSaved` or `unknown` (research R-03). Editing the draft returns to `idle`. While any save of the vehicle is `saving`, no other can start (R-01).

## Return address

History state `{ search: string }`; used only when the text starts with `?`.
