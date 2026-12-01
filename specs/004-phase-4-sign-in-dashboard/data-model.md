# Data model: Phase 4

No entity is stored by the app. Response shapes are `packages/contracts` and are unchanged.

## Dashboard view (address)

| Parameter | Rule | When invalid |
|---|---|---|
| `make`, `model` | Non-empty text | Empty means no filter. An unknown value stays selected |
| `minDays`, `maxDays` | Whole number of at most 9 digits; min not above max | Error on the control; not sent; no results shown |
| `page` | Whole number from 1 | Treated as 1 |

An applied filter change removes `page`. Reset removes all five.

## Session

| State | Event | Next |
|---|---|---|
| Unknown | `/auth/me` answers | Signed in |
| Unknown | `UNAUTHENTICATED` | Signed out, with return address |
| Unknown | Other failure | Unknown: error with retry |
| Signed out | Sign-in succeeds | Unknown, new cache |
| Signed in | Sign-out, `UNAUTHENTICATED`, other tab | Signed out or Unknown, new cache |

## Region states

Every data region is `loading`, `error`, `empty` or content (R-06). The KPI region has no empty state: a filtered set without vehicles has real figures (BR-36).

| Region | Needs | Empty |
|---|---|---|
| Session check | me | Not possible |
| Filters | facets | Selects offer only "All" |
| KPI tiles | inventory, config | Not possible |
| Table | inventory, config | No vehicles match; or the page is past the last one |
| Panel, vehicles | data quality | No vehicle problems |
| Panel, rows not imported | data quality | No such rows |
