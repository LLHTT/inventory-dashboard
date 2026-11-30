# Contract: API

Routes and error codes: [system design §4](../../../docs/system-design.md). Schemas live in `packages/contracts`; this file fixes their shape. All paths start with `/api`.

## Routes

| ID | Method and path | Session | Token | Request | Success | Errors besides `INTERNAL` |
|---|---|---|---|---|---|---|
| `health` | GET `/health` | No | No | – | 200 `Health` | – |
| `login` | POST `/auth/login` | No | No | `{loginIdentifier, password}` | 200 `{user, store}` | `VALIDATION`, `RATE_LIMITED`, `INVALID_CREDENTIALS` |
| `logout` | POST `/auth/logout` | Yes | Yes | – | 204 | `UNAUTHENTICATED`, `CSRF` |
| `me` | GET `/auth/me` | Yes | – | – | 200 `{user, store, csrfToken}` | `UNAUTHENTICATED` |
| `config` | GET `/config` | Yes | – | – | 200 `Config` | `UNAUTHENTICATED` |
| `inventory` | GET `/inventory` | Yes | – | query `make?`, `model?`, `minDays?`, `maxDays?`, `page?` | 200 `InventoryPage` | `UNAUTHENTICATED`, `VALIDATION` |
| `facets` | GET `/inventory/facets` | Yes | – | – | 200 `{makes[], models[]}` | `UNAUTHENTICATED` |
| `dataQuality` | GET `/data-quality` | Yes | – | – | 200 `DataQuality` | `UNAUTHENTICATED` |
| `vehicle` | GET `/vehicles/:id` | Yes | – | – | 200 `VehicleDetail` | `UNAUTHENTICATED`, `NOT_FOUND` |
| `logAction` | POST `/vehicles/:id/actions` | Yes | Yes | `{actionCode, note?}` | 201 `{event, currentAction}` | `UNAUTHENTICATED`, `CSRF`, `VALIDATION`, `INVALID_ACTION_CODE`, `NOT_FOUND`, `VEHICLE_NOT_AGING` |

No other method or path exists. Health, login: the only routes without a session.

## Shapes

`null` means the value is missing or there is no value. No schema has a default.

| Shape | Fields |
|---|---|
| `user` | `id`, `loginIdentifier`, `displayName` |
| `store` | `id`, `name`, `timezone` |
| `Config` | `agingThresholdDays`, `actions[] {code, label, definition}` (active only), `currency`, `locale` |
| `CurrentAction` | `{code, label}` or `null` |
| `Vehicle` | `id`, `stockNumber?`, `vin?`, `vinFlag`, `make?`, `model?`, `modelYear?`, `inventoryType?`, `status?`, `listPrice?`, `inStockSince?`, `daysInStock?`, `isAging`, `agingStartDate?`, `dqCodes[]`, `currentAction` (`?` = nullable, always present) |
| `Kpis` | `agingCount`, `agingValue`, `agingWithoutPriceCount`, `averageDaysInStock?`, `agingPercent?` (0–100), `noDateCount` |
| `InventoryPage` | `items: Vehicle[]`, `page`, `pageSize` (50), `total`, `kpis`, `lastSyncedAt`, `synthetic` |
| `DataQuality` | `vehicles[] {id, stockNumber?, vin?, make?, model?, status?, dqCodes[], rawRow}`, `importExceptions[] {id, reason, rawRow}` |
| `ActionEvent` | `id`, `actionCode`, `label`, `note?`, `userName`, `createdAt`, `previousStay` |
| `VehicleDetail` | `vehicle: Vehicle`, `sourceStatus?`, `history: ActionEvent[]` (newest first), `canLogAction` |

Dates are `YYYY-MM-DD`; instants are ISO 8601 UTC. Averages and percentages are not rounded.

## Request rules

- Checks run in this order: session, anti-forgery token (`x-csrf-token`), input, record. Login: input, rate limit, credentials.
- A request body must be JSON; `logout` has none. Unknown body fields, and unknown query parameters on `inventory`, are `VALIDATION`, so a caller cannot send a store ID or a sort. Routes without a query ignore one.
- `minDays`, `maxDays`: whole numbers, 0 or more, minimum not above maximum. `page`: whole number, 1 or more. Make and model match exactly.
- `note`: at most 1,000 characters; blank is stored as `null`.
- A missing `actionCode` is `VALIDATION`; a code that is unknown or inactive is `INVALID_ACTION_CODE`.
- Another store's vehicle ID and an unknown ID give the same `NOT_FOUND` answer, apart from `requestId`.

## Errors

The existing envelope `{error: {code, message, requestId, details?}}`.

| Code | Status |
|---|---|
| `UNAUTHENTICATED`, `INVALID_CREDENTIALS` | 401 |
| `CSRF` | 403 |
| `NOT_FOUND` | 404 |
| `VEHICLE_NOT_AGING` | 409 |
| `VALIDATION`, `INVALID_ACTION_CODE` | 422 |
| `RATE_LIMITED` | 429 |
| `INTERNAL` | 500 |
