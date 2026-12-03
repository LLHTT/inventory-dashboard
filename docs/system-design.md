# System Design: Intelligent Inventory Dashboard (MVP)

Status: approved. Source of truth: `.specify/memory/constitution.md` and `docs/domain/*` (frozen 2026-11-27). This document designs [MVP] items only. Decisions are recorded in [`docs/adr/`](adr/). The frontend delivery built part of this design; the current delivery builds the rest (§1.1).

## 1. Context and scope

A manager signs in and sees their store's unsold inventory. Aging vehicles are highlighted, KPIs are computed from the filtered list, and data-quality problems are visible. The manager logs actions on aging vehicles, and every action goes into an append-only log. Data comes from a one-time synthetic seed load.

| In scope [MVP] | Out of scope [LATER] (seam in §8) |
|---|---|
| Login/logout, one role (manager), one store per user (BR-39–42) | GM/read-only roles BR-L09; sign-up/reset BR-L10; group views BR-L11 |
| Aging list, filters, KPIs, aging section (BR-01–09, BR-28–38) | Buckets BR-L01; per-store threshold BR-L02 |
| DQ panel and import exceptions (BR-13–14, BR-23–27) | VIN decoding BR-L04; stale status BR-L06 |
| Action log + history, current action on the list (AR-01–11) | Transfers BR-L03; action completion; bulk logging |
| Seed loader + dev reset (BR-15–22) | DMS sync / repeated sync BR-L05 |
| Metric instrumentation (MR-01–03) | Metric calculation, analytics UI MR-04–08 |
| — | Price history BR-L07; sold-vehicle history UI BR-L14; multi-currency BR-L12 |

Assumed volume: several thousand vehicles per store (OQ-25).

### 1.1 Delivery scope

The frontend delivery built the web app on a mock ([plan](frontend-plan.md), [ADR-0009](adr/0009-mock-api.md)). The backend delivery built the rest in phases 7–12 and connected them ([plan](backend-plan.md)); the mock serves frontend tests only ([ADR-0013](adr/0013-mock-for-frontend-tests.md)). The table gives the state.

| Part | State | Note |
|---|---|---|
| React app and design system | Built | §6 |
| Contracts (`packages/contracts`) | Built | Shared by the web app, API and mock |
| Business rules (`packages/domain`) | Built | One definition, used by the API and the mock |
| HTTP API (§4) | Built | The web app runs on it |
| Sessions, CSRF, sign-in limit, store isolation (§5) | Built | Identity is mocked: demo accounts (§5.1) |
| Tables, migrations, append-only triggers, seed loader, development reset | Built | |
| Observability (§9) | Built | |
| Docker Compose run (`db`, `api`, `web`) | Built | This machine only |
| Mock API | Built | Frontend tests only; not in a production build |
| Real authentication, hosting, TLS | Out of scope | |
| [LATER] items (§8) | Designed only | |

## 2. Architecture

A modular monolith in TypeScript: a React single-page app and a Fastify JSON API over PostgreSQL. The request path is SPA → JSON/HTTP → route → use case or query → store-scoped repository → Postgres.

| Why | How the architecture delivers it |
|---|---|
| Maintainability | One language and shared Zod contracts across web and API; Clean layering with dependencies pointing inward; feature-based frontend |
| Extensibility | Ports (`Clock`, `ActivityLog`, `InventorySource`) and a single scope policy give each [LATER] item a seam (§8); the API can serve other clients |
| Store isolation | One store-scoped data layer, backed by database constraints (§5) |
| Append-only action log | Insert-only repositories, no update or delete routes, and a database trigger |
| No unneeded infrastructure | Three containers; no microservices, queues or caches, since no [MVP] requirement needs them |

Details and rejected alternatives: [ADR-0001](adr/0001-stack.md).

**Component roles**

| Component | Role |
|---|---|
| `apps/web` (React SPA, served by nginx) | Shows the dashboard and vehicle pages, holds the filters in the URL, and calls the API through one client |
| `apps/api` (Fastify) | Authenticates, scopes every request to the user's store, runs the use cases and queries, and validates input and output |
| PostgreSQL | Stores vehicles, action events, sessions and activity. Enforces append-only and same-store rules with triggers and foreign keys |
| `packages/contracts` | Zod schemas and types for every request and response, shared by the web app, the API and the mock |
| `packages/domain` | Pure business rules: aging, KPIs, status mapping, store date, current action |
| `packages/mock-api` | MSW mock of the API, for frontend tests only (ADR-0013) |
| CLI in the api image | `migrate`, `seed` and `db:reset`. No request can reach it |

**Stack**

| Concern | Choice |
|---|---|
| Frontend | React 19 + Vite + TS, React Router, TanStack Query, Tailwind v4 + `cva` ([ADR-0008](adr/0008-ui-stack.md)) |
| Backend | Node 22 + Fastify + TS; one helper validates each route against the Zod contracts |
| Contracts | `packages/contracts`: Zod schemas and inferred types shared by web and api |
| Database / data access | PostgreSQL 16 + Drizzle ORM (SQL-like, typed, migrations) |
| Auth (decides OQ-20) | Seeded demo accounts with passwords hashed by `scrypt` (`node:crypto`), server-side session in Postgres via `@fastify/session`, `@fastify/cookie`, `@fastify/csrf-protection`, `@fastify/rate-limit`. [ADR-0002](adr/0002-auth-session.md), [ADR-0012](adr/0012-demo-sign-in.md) |
| Testing | Vitest, React Testing Library + MSW, Playwright with axe. Backend: Vitest API integration against the compose Postgres `inventory_test` DB, truncated between tests |
| Local run | `docker compose up`: `db`, `api` (migrate → seed-if-empty → serve), `web` (nginx serving the built SPA and proxying `/api`, so everything is same-origin) |

**Why these technologies**

| Choice | Why |
|---|---|
| TypeScript across web, API and domain | One language, and types shared through the contracts, so the two sides cannot drift |
| React + Vite, TanStack Query | A single-page app fits two screens. Query handles server state, caching and refresh |
| Tailwind v4 + `cva`, project components | A design system the checks can enforce (ADR-0008) |
| Fastify + Zod | Small, fast, with schema validation on each route |
| PostgreSQL + Drizzle | Relational data with constraints and triggers that enforce isolation and append-only; typed SQL-like queries and migrations |
| Server-side session cookie + CSRF | The server can end a session, and the browser never holds a token it can leak (ADR-0002) |
| Vitest, Testing Library, MSW, Playwright + axe | One runner for unit to integration; a real browser and accessibility checks for journeys |
| Docker Compose | The whole system starts with one command and no extra service |

The rejected alternatives are in [ADR-0001](adr/0001-stack.md).

## 3. Diagrams

### 3.1 C4 context
```mermaid
flowchart LR
  M[Store manager<br/>Person] -->|views aging stock, logs actions| S[Inventory Dashboard<br/>Software system]
  D[Developer<br/>Person] -->|runs seed / dev reset CLI| S
  SEED[(Synthetic seed files<br/>CSV + JSON)] -->|one-time load| S
  DMS[DMS - LATER]:::later -.->|InventorySource port| S
  classDef later stroke-dasharray: 5 5,color:#888
```

### 3.2 C4 container
```mermaid
flowchart LR
  B[Browser] -->|HTTPS, same origin| W[web: nginx<br/>static React SPA]
  W -->|/api/* proxy, JSON + session cookie| A[api: Fastify<br/>Node 22]
  A -->|SQL via Drizzle| P[(db: PostgreSQL 16<br/>inventory, inventory_test)]
  C[CLI in api image<br/>migrate, seed, db:reset] -->|SQL| P
  A -->|JSON logs stdout| L[Container logs]
```

### 3.3 ER diagram (from data-model.md)
```mermaid
erDiagram
  store ||--o{ user : has
  store ||--o{ vehicle : has
  store ||--|| sync_run : "MVP: one"
  store ||--|| baseline_snapshot : "MVP: one"
  sync_run ||--o{ import_exception : records
  vehicle ||--o{ action_event : "insert-only"
  user ||--o{ action_event : logs
  user ||--o{ activity_event : "insert-only"
  store {
    uuid id PK
    text name
    text timezone
  }
  user {
    uuid id PK
    uuid store_id FK
    text login_identifier UK
    text credential
    text display_name
    timestamptz created_at
  }
  vehicle {
    uuid id PK
    uuid store_id FK
    text vin
    text vin_flag
    text stock_number
    text make
    text model
    int model_year
    text inventory_type
    text source_status
    text status
    date in_stock_since
    numeric list_price
    jsonb raw_row
    text_arr dq_codes
  }
  action_event {
    uuid id PK
    uuid store_id FK
    uuid vehicle_id FK
    uuid user_id FK
    text action_code
    text note
    timestamptz created_at
    date in_stock_since_at_event
    int days_in_stock_at_event
    int threshold_at_event
    text idempotency_key
  }
  sync_run {
    uuid id PK
    uuid store_id FK
    timestamptz finished_at
    int rows_received
    int rows_stored
    int rows_excepted
  }
  import_exception {
    uuid id PK
    uuid store_id FK
    uuid sync_run_id FK
    jsonb raw_row
    text reason
  }
  baseline_snapshot {
    uuid store_id PK
    timestamptz taken_at
    int threshold
    int aging_count
    numeric aging_value
  }
  activity_event {
    uuid id PK
    uuid store_id FK
    uuid user_id FK
    text type
    timestamptz created_at
  }
```
Physical additions (not domain entities):
- Composite FKs `action_event(vehicle_id, store_id) → vehicle(id, store_id)` and `(user_id, store_id) → user(id, store_id)`. The database itself then rejects an event whose store differs from the vehicle's or the user's store.
- A unique index on `action_event(user_id, idempotency_key)`.
- CHECK `rows_received = rows_stored + rows_excepted`.
- An infrastructure table `session(sid, sess jsonb, expires_at)`.

### 3.4 (a) Login and session
```mermaid
sequenceDiagram
  participant SPA
  participant API as Fastify API
  participant DB as Postgres
  SPA->>API: POST /api/auth/login {loginIdentifier, password}
  Note over API: rate-limit 5/15min per IP+identifier
  API->>DB: select user by login_identifier
  API->>API: PasswordHasher.verify(credential, password)
  alt invalid
    API-->>SPA: 401 {error.code: INVALID_CREDENTIALS} (log auth.login_failed)
  else valid
    API->>DB: regenerate session (userId, storeId), insert session row
    API->>DB: ActivityLog.record(login) (MR-01)
    API-->>SPA: 200 {user, store} + Set-Cookie sid (httpOnly, SameSite=Lax, Secure in prod)
  end
  SPA->>API: GET /api/auth/me (cookie)
  API-->>SPA: {user, store, csrfToken}
  Note over SPA: csrfToken kept in memory, sent as x-csrf-token on every POST
  SPA->>API: POST /api/auth/logout (cookie + csrf)
  API->>DB: delete session row
  API-->>SPA: 204, cookie cleared
```

### 3.5 (b) Loading the aging list for a store
```mermaid
sequenceDiagram
  participant SPA
  participant API
  participant Auth as auth preHandler
  participant Q as InventoryQuery (store-scoped)
  participant R as domain (pure)
  participant DB
  SPA->>API: GET /api/inventory?make=&model=&minDays=&maxDays=&page=
  API->>Auth: load session → RequestContext {userId, storeId, storeTz}
  Auth-->>API: 401 if no valid session (AC-22)
  API->>API: today = storeToday(storeTz, clock.now()) (pure domain)
  API->>Q: list(filters, page, today, threshold)
  Q->>DB: SELECT vehicles WHERE store_id=$ctx AND status IN (in_stock,in_transit)
  DB-->>Q: rows
  Q-->>API: rows, lastSyncedAt
  API->>R: age, filter, order, aggregate (today, threshold, filters)
  R-->>API: page, total, aggregates
  API->>API: CurrentActions port (implemented by actions) → current action of each vehicle on the page (AR-11, ADR-0010)
  API->>R: deriveKpis(aggregates) (%, avg, null when denominator 0)
  API->>DB: ActivityLog.record(dashboard_view) (MR-01)
  API-->>SPA: {items, page, pageSize, total, kpis, lastSyncedAt, synthetic}
```

### 3.6 (c) Logging an action
```mermaid
sequenceDiagram
  participant SPA
  participant API
  participant UC as actions: LogAction
  participant I as inventory (public entry)
  participant R as actions: scoped repo
  participant DB
  SPA->>API: POST /api/vehicles/:id/actions {actionCode, note} + x-csrf-token
  API->>API: auth + CSRF + Zod validation
  API->>UC: execute(ctx, vehicleId, actionCode, note)
  UC->>UC: config.isActiveCode(actionCode)? else 422 INVALID_ACTION_CODE (AR-01, AR-08)
  UC->>I: getAgedVehicle(ctx, vehicleId, today, threshold) [WHERE store_id=$ctx]
  I-->>UC: null → 404 NOT_FOUND (+ log authz.cross_store_denied if exists elsewhere)
  UC->>UC: row.isAging? else 409 VEHICLE_NOT_AGING (AR-02)
  UC->>R: actionEvents.insert({storeId: ctx, vehicleId, userId: ctx, code, note, snapshot fields from row}) (MR-03)
  R->>DB: INSERT action_event (composite FKs enforce same store)
  UC-->>API: event
  API-->>SPA: 201 {event, currentAction}
```

### 3.7 Data flow in words

1. **Load (once):** a developer runs the `seed` CLI. It reads the synthetic CSV and JSON files, classifies every row with the domain rules (a vehicle record or an import exception, BR-24), and writes stores, users, vehicles, exceptions, a sync run and a baseline snapshot in one all-or-nothing transaction (BR-16).
2. **Sign in:** the browser posts the demo credentials. The API checks the password hash, creates a server-side session in Postgres and sets an `httpOnly` cookie. `GET /auth/me` returns the user, the store and a CSRF token (§3.4).
3. **Read:** for each request the API turns the session into `{userId, storeId, storeTz}`, fetches only that store's rows through a store-scoped query, and runs the pure domain functions for aging, filters, order and KPIs. The response is validated against the shared contract and rendered by the browser (§3.5).
4. **Write:** the manager posts an action. The API checks the session, the CSRF token and the input, checks the vehicle is aging, and inserts one append-only `action_event` with the snapshot fields. The browser then refreshes the affected queries (§3.6).
5. **Observe:** every request carries a request ID. Security events and errors go to the logs, and logins and dashboard views go to `activity_event` (§9).

## 4. Backend architecture

One process, grouped **by module, with layers inside** ([ADR-0007](adr/0007-backend-modules.md)).

| Module | Does | Owns tables | May use |
|---|---|---|---|
| `auth` | Login, logout, session, password hashing | `store`, `user`, `session` | `shared` |
| `inventory` | List, filters, KPIs, facets, data quality, aging, seed classification; declares the `CurrentActions` port | `vehicle`, `sync_run`, `import_exception`, `baseline_snapshot` | `shared` |
| `actions` | Vehicle detail, history, `LogAction`, current action; implements `CurrentActions` | `action_event` | `inventory`, `auth`, `shared` |
| `seed` (CLI only) | `LoadSeed`, `ResetDatabase` | none; writes all tables | `inventory`, `auth`, `shared` |

`activity_event` is written only through the shared `ActivityLog` adapter.

```mermaid
flowchart TB
  APP[app: Fastify, plugins, health<br/>composition-root.ts]
  CLI[cli: seed, db:reset]
  subgraph MOD[modules]
    AUTH[auth]
    ACT[actions]
    INV[inventory<br/>queries + domain rules]
    SEED[seed]
  end
  SH[shared<br/>config, clock, store date, RequestContext,<br/>store scoping, ActivityLog, db schema]
  DB[(PostgreSQL)]
  SRC([InventorySource port<br/>seed CSV now, DMS LATER])

  APP -->|routes| AUTH
  APP -->|routes| INV
  APP -->|routes| ACT
  CLI --> SEED
  ACT -->|aging state| INV
  ACT -->|display names| AUTH
  SEED -->|classify, baseline| INV
  SEED -->|hash passwords| AUTH
  SEED --> SRC
  MOD --> SH
  MOD --> DB
```

**Rules**
- A module imports another only through its `index.ts`, in the directions above.
- A module queries only its own tables. Exceptions: `seed`, and foreign keys in the shared schema.
- The list needs current actions, which `actions` owns. `inventory` declares a `CurrentActions` port, `actions` implements it, and `app/` connects them, so `inventory` still imports no other module ([ADR-0010](adr/0010-current-action-on-list.md)).
- Inside a module, dependencies point inward: `http` and `infrastructure` → `application` → `domain`. A layer exists only where there is logic.
- Simple reads (inventory list, DQ panel, facets, vehicle detail) need no use case. Routes call store-scoped queries directly. Vehicle detail combines the `inventory` entry with the `actions` history.

**Layers**
- **domain**: pure functions with no I/O, in `packages/domain` with one folder per owner ([ADR-0009](adr/0009-mock-api.md)). `inventory` and `actions` import only `shared` and their own folder.
  - `shared`: `toStoreDate(instant, tz)` and `storeToday(tz, now)`, the only timezone conversion (BR-05).
  - `actions`: `currentAction(events, inStockSince, tz)` (AR-04) and `isPreviousStay` (AR-05).
  - `inventory`: aging (BR-04–08), `deriveKpis(aggregates)` (BR-33–36, BR-38), and seed classification `mapStatus`, `parseDate`, `parsePrice`, `vinFlag`, `dqCodes` (BR-01–03, BR-13–14, BR-23–27).
- **application/**: use cases with real rules (`Login`, `LogAction`, `LoadSeed`, `ResetDatabase`) and their ports (`Clock`, `PasswordHasher`, `ActivityLog`, `AppConfig`, scoped repositories).
- **infrastructure/**: port adapters, store-scoped repositories and queries ([ADR-0003](adr/0003-data-access-isolation.md)). Queries compute nothing about days: aging, filters, order and KPIs are defined only in `domain` ([ADR-0011](adr/0011-aging-in-domain.md)).
- **http/**: each module's routes. Plugins (auth, CSRF, errors, logging) and manual DI (`composition-root.ts`, no container) sit in `app/`.
- **Events:** there is no event bus. Use cases call the `ActivityLog` port directly. [ADR-0006](adr/0006-no-event-bus.md) covers the decision and when to change it.

**API (JSON, `/api`, Zod contracts)**

| Method | Path | Notes |
|---|---|---|
| POST | `/auth/login`, `/auth/logout` | Rate-limited login; logout needs CSRF |
| GET | `/auth/me` | User, store, csrfToken |
| GET | `/config` | Active actions, currency/format, threshold (display only) |
| GET | `/inventory` | Filters and page (50), in the fixed BR-29 order → items (with current action) + KPIs + lastSyncedAt + synthetic mark |
| GET | `/inventory/facets` | Make and model values for filters (store-scoped) |
| GET | `/data-quality` | Vehicle DQ codes + import exceptions (BR-25) |
| GET | `/vehicles/:id` | Detail, derived aging, current action, history, `canLogAction` |
| POST | `/vehicles/:id/actions` | The only write in the app. No PUT/PATCH/DELETE exists anywhere (AC-30) |
| GET | `/health` | Outside `/api` auth; `SELECT 1` |

Error format, used everywhere: `{ "error": { "code": "NOT_FOUND", "message": "...", "requestId": "..." , "details"?: [...] } }`. Codes: `UNAUTHENTICATED` 401, `INVALID_CREDENTIALS` 401, `CSRF` 403, `NOT_FOUND` 404, `VEHICLE_NOT_AGING`/`IDEMPOTENCY_CONFLICT` 409, `VALIDATION`/`INVALID_ACTION_CODE` 422, `RATE_LIMITED` 429, `INTERNAL` 500. Responses never include stack traces.

**Idempotency of `POST /vehicles/:id/actions`** ([plan](backend-plan.md) §5)

| Request | Result |
|---|---|
| No `Idempotency-Key` header | A new event |
| A new key | A new event, kept with the key; keys are unique per user |
| Same key, same content (vehicle, code, note) | `201` with the original event; nothing is created. Also if the vehicle no longer ages or the code was retired |
| Same key, other content | `409 IDEMPOTENCY_CONFLICT`; nothing is created |
| Concurrent requests with one key | A database uniqueness constraint decides; one event results |

The form sends one key for each submission and keeps it while the same content is retried. The key lives as long as the form's draft: after leaving the vehicle or reloading, saving is a new submission.

Two managers logging on one vehicle is not a conflict: both events are kept (AR-03), the latest is current (AR-04), and no warning is given.

## 5. Authorization design (store isolation)

Full detail is in [ADR-0003](adr/0003-data-access-isolation.md).

1. **Authenticate once.** A global `preHandler` on `/api/*` turns the session into `RequestContext {userId, storeId, storeTz}`. The only routes that skip it are on an explicit allowlist: `/auth/login` and `/health`.
2. **Scope in one layer.** Each request builds `repos = makeScopedRepos(db, ctx.storeId)`. Every repository and query method adds `store_id = ctx.storeId`. No method takes `storeId` from the caller, and no route sees an unscoped `db`.
3. **Requests by ID for another store's record:** the lookup is `WHERE id=$id AND store_id=$ctx`, so it finds nothing and the API returns **404**. It never returns 403, so the other store's record is not revealed (BR-14).
4. **Writes:** `store_id` and `user_id` always come from `ctx`. Composite FKs reject any event whose store differs from the vehicle's or the user's (defence in depth).
5. **Append-only:** repositories expose only `insert` and `list`. A DB trigger raises on `UPDATE`/`DELETE` of `action_event` and `activity_event`. The dev reset uses `TRUNCATE`, which does not fire row triggers.
6. **How it is tested:**

| Test | ACs |
|---|---|
| Route-table test: every registered `/api` route not on the allowlist returns 401 without a session and writes nothing | AC-22 |
| Isolation matrix: managers A and B, each calling every route (list, filters, facets, KPIs, DQ, detail, history, POST action) with the other store's IDs → 404 or own-store data only; row counts in the other store unchanged | AC-23 |
| Same VIN in both stores: no `duplicate` flag, no reference to the other store | AC-17, AC-09 |
| Route table has no PUT/PATCH/DELETE; direct SQL `UPDATE action_event` raises | AC-30 |

### 5.1 Sign-in in the backend

On 2026-12-01 the project owner decided that sign-in stays mocked in the backend, and that the server still enforces sessions and store isolation. Only identity is mocked: the accounts are seeded demo accounts with a published password. Sessions, CSRF, the sign-in limit and isolation are as designed in §3.4, this section and ADR-0002 ([ADR-0012](adr/0012-demo-sign-in.md)).

## 6. Frontend

**Routes**

| Path | Screen | Data |
|---|---|---|
| `/login` | Login form | `POST /auth/login` |
| `/` | Dashboard: header (store, last synced at, "Synthetic data" badge, logout), KPI bar, filters, aging-first table with aging highlight (BR-30) and current action (AR-11), DQ panel | `/inventory`, `/inventory/facets`, `/data-quality`, `/config` |
| `/vehicles/:id` | Vehicle detail: attributes, derived aging, current action, action form (only when `canLogAction`), history with "previous stay" label; no history for a sold vehicle (BR-L14) | `/vehicles/:id`, `/config`, `POST …/actions` |
| `/design-system` | Gallery of tokens and component variants | None |
| any other | "Page not found", for a signed-in manager | None |

**Component diagram**
```mermaid
flowchart TB
  subgraph WEB[apps/web]
    APPL[app<br/>routes, session, RequireAuth,<br/>DashboardPage, VehiclePage, startMocks]
    subgraph FEAT[features: no imports between them]
      FA[auth]
      FI[inventory]
      FD[data-quality]
      FV[vehicle]
    end
    DS[shared/design-system<br/>tokens, ui]
    SH[shared<br/>config, format]
    Q[TanStack Query<br/>server-state cache]
    CL[shared/api<br/>client]
  end
  URL[URL search params<br/>filters, page]
  C[[packages/contracts<br/>Zod schemas and types]]
  API[API: Fastify<br/>MSW mock in frontend tests]

  APPL -->|composes through index.ts| FEAT
  FEAT --> DS
  FEAT --> SH
  FEAT -->|query and mutation hooks| Q
  FI <--> URL
  Q --> CL
  CL -->|fetch, session cookie, CSRF header| API
  CL -.->|401: clear cache, go to /login| APPL
  CL --> C
  API --> C
```

**Folder structure (feature-based)**
```
apps/web/src/
  app/            routes.tsx, session.tsx (query cache per session), RequireAuth.tsx, LoginRoute, DashboardPage and VehiclePage (compose features), startMocks.ts
  shared/api/     client.ts (fetch wrapper: credentials, csrf header, response validation, error → ApiError, reports a missing session)
  shared/query/   the refresh rule and the loading, error or data state of a query
  shared/design-system/  tokens.css, ui/ (Button, Badge, Card, Input, Select, Table, KpiTile, StateView, PageLayout, TextLink)
  shared/config/  useConfig, its query key and a refresh
  shared/format/  money and date formatting (formats from /config)
  shared/vehicle/ names of vehicle status, type and VIN problems
  shared/focus/   KeepFocus: the focus stays in a region whose content is replaced
  features/auth/       index.ts, queryKeys.ts, LoginForm, SignOutButton, useMe, useLogin, useLogout
  features/inventory/  index.ts, queryKeys.ts, InventorySection, SyncStatus, KpiBar, FilterBar, InventoryTable, useInventorySearch (URL ↔ filters)
  features/data-quality/ index.ts, queryKeys.ts, DqPanel, useDataQuality
  features/vehicle/    index.ts, queryKeys.ts, VehicleSection, VehicleDetails, ActionForm, ActionHistory, useVehicle, useLogAction
```

**Feature boundaries (constitution XII)**
- A feature imports only from `shared/` and `@inventory/contracts`, never from another feature.
- `app/` imports a feature only through its `index.ts`.
- Each feature owns its query keys.
- When one feature's change affects another, `app/` connects them through a callback. The MVP has one: `onActionLogged`, because the inventory list shows the current action (AR-11).
- Only `shared/api` calls `fetch`.

**State boundaries**
- Server state lives in TanStack Query.
- Filters and page live in URL search params. Query keys are derived from the URL (`['inventory', searchParams]`), so views can be shared and the back button works.
- Local UI state (form inputs, open panels) uses `useState`.
- There is no global store library; nothing needs one.
- After `useLogAction` succeeds, it calls `onActionLogged` and invalidates `['vehicle', id]`. `app/` then invalidates the inventory queries through the `inventory` feature's public entry. A failed save is never retried on its own.
- `app/` also gives the inventory table each vehicle's address, with the dashboard's query as history state for the way back.
- The dashboard refetches on window focus and every 60 seconds while visible, shows "last synced at" and never labels data as live (BR-17). A failed refresh shows the error instead of the old data.

**Auth handling**
- `RequireAuth` wraps the protected routes and uses `useMe`. If a later session check fails, the open screen is hidden with React `Activity`: it keeps what was typed and requests nothing until the check succeeds.
- The API client reports an `UNAUTHENTICATED` answer to `app/`, which replaces the query cache and goes to `/login?next=…`. `next` is followed only if it is an address of this app, and its filters are dropped when another manager signs in.
- Each history entry is recorded with the manager who saw it (`sessionStorage`, user IDs only), so another manager returning to it gets it without its filters.
- Sign-in, sign-out and expiry tell the other tabs of the browser (`BroadcastChannel`), which replace their caches too.
- No token is ever readable by JS: the session lives in an httpOnly cookie. The CSRF token is held in memory only.

**States**
- Every data region (KPI bar, table, DQ panel, history, facets) has loading, empty and error views from `StateView`.
- The KPI bar always shows "last synced at" and the DQ count next to "% of lot aging" (BR-17, BR-38).
- Detailed behaviour belongs in each slice's spec.

**UI:** Tailwind v4 and project components ([ADR-0008](adr/0008-ui-stack.md)). All UI follows the [design system](design-system/README.md).

**Frontend tests:** unit, contract, component and integration tests with Vitest, React Testing Library and MSW; Playwright journeys, accessibility and visual tests. See the [plan](frontend-plan.md) §6.

**Dashboard layout (low fidelity)**
```
┌ Header: Store A · Last synced 2026-11-27 14:02 · [Synthetic data] ·              Sign out ┐
├ Filters: [Make ▾] [Model ▾] [Min days] [Max days] [Reset]                         ┤
├ KPI bar: Aging count │ Aging value (n lack price) │ Avg days │ % lot aging (DQ: n) ┤
├ Inventory table (aging rows first, highlighted badge)                              ┤
│  Stock# │ VIN(flag) │ Make │ Model │ Status │ Days │ Price │ Aging │ Action        │
│  Previous · Page x of y · Next                                                     │
├ Data quality: vehicles with codes │ rows not imported                              ┤
└────────────────────────────────────────────────────────────────────────────────────┘
```

## 7. Maintainability

**Monorepo (pnpm workspaces)**
```
apps/api/src/
  app/                    server, plugins, composition-root.ts
  modules/{auth, inventory, actions, seed}/
                          index.ts (public entry), application/, infrastructure/, http/ (as needed)
  shared/                 config, request context, activity log, db (schema, migrations, scoping)
  cli/                    migrate, seed, db:reset
apps/web/src/{app, shared, features}
packages/contracts/src/   (Zod schemas: auth, inventory, vehicle, dq, config, errors)
packages/domain/src/{shared, inventory, actions}
packages/mock-api/        (MSW handlers, in-memory store, synthetic seed)
                          package names: @inventory/{contracts, domain, mock-api}
config/app.config.json    (policy)
seed/                     (manifest.json, stores.json, inventory/<store>.csv, action-events.json)
docker-compose.yml        db, api and web
docker/                   images, nginx configuration, database setup
docker/db-init.sql        creates inventory_test beside inventory
```

**Configuration (constitution VI)**
- **Policy** lives in `config/app.config.json` and is Zod-validated at startup (fail fast). It holds `aging_threshold_days`, `actions[] {code,label,definition,active}`, `source_status_mapping`, `source_date_formats`, `currency`, `display_format`.
- **Environment variables (web):** `VITE_API_MODE`, set only by the `mock` mode of the frontend tests; `API_PORT` for the development proxy.
- **Environment variables (api):** `DATABASE_URL`, `APP_ENV` (`development` | `test` | `production`), `LOG_LEVEL`, `PORT`; `SESSION_SECRET` (32 characters or more) and `COOKIE_SECURE` (`true` or `false`); optional `API_HOST` (the address to listen on; this machine when unset) and `TRUSTED_PROXY` (the proxy whose forwarded address and protocol are believed). `.env.example` holds development values. Optional: `DB_PORT` (Compose) and `TEST_DATABASE_URL` (backend tests; the name must end in `_test`).
- Logic and UI contain no threshold or action literals. The UI reads them from `GET /config`.

**Developer commands**

| Command | What it does |
|---|---|
| `pnpm install` | Installs dependencies |
| `pnpm dev` | Starts the web app, passing `/api` to the local API |
| `pnpm build` | Builds the production app |
| `pnpm test` | Runs unit, contract, component and integration tests |
| `pnpm check` | Typecheck, lint, architecture checks, tests, AC coverage |
| `pnpm test:e2e` | Journeys, accessibility and keyboard tests |
| `pnpm test:visual` | Visual tests, with the browser in a container (needs Docker) |
| `pnpm test:visual:update` | Rewrites the approved images (needs Docker) |
| `pnpm check:violations` | Proves that each check rejects a violation (needs Docker and the database) |
| `docker compose up -d --wait db` | Starts the database |
| `pnpm test:api` | Runs the backend tests against the database ([plan](backend-plan.md) §6) |
| `pnpm --filter api start` | Starts the API |
| `pnpm --filter api db:generate`, `db:migrate` | Generates and applies migrations |
| `pnpm --filter api seed` | Seed loader (BR-19) |
| `APP_ENV=development pnpm --filter api db:reset` | Development reset (BR-22) |
| `docker compose up` | Builds and starts the system; the API container migrates, seeds an empty database, then serves |
| `pnpm test:smoke` | J1 and J2 against containers of their own |
| `pnpm check:build` | A production build holds no mock |

**Testing strategy (constitution VII): selective TDD**
- Business rules and isolation are written **test-first**: the AC becomes a failing test, then the code makes it pass. UI and framework/setup code are tested **after** they are built.
- Every test name starts with its AC ID (`it('AC-19: …')`).
- A CI script greps the test names to check that AC-01…AC-36 are all present. AC-10, 11, 12 and 33 count only from backend tests; backend coverage is tracked separately.
- The table below describes the full system. Test layers are in the [frontend plan](frontend-plan.md) §6 and the [backend plan](backend-plan.md) §6.

| Area | Approach | Tooling | ACs |
|---|---|---|---|
| Domain pure functions (`storeToday`, `currentAction`, `deriveKpis`, seed classification) | Strict TDD | Vitest | AC-03, 08, 13, 15, 19, 20 |
| Inventory query and routes | Test-first integration | Vitest + `app.inject` + `inventory_test`, `TRUNCATE` in `beforeEach`, serial | AC-01–07, 16, 18, 19 |
| Isolation + append-only | Harness written together with the first protected route; every new route is added to it | same | AC-09, 17, 22, 23, 30 |
| Seed loader / reset | Test-first | Vitest calling the CLI use cases | AC-10–14, 33 |
| `LogAction` + vehicle history | Test-first | API integration | AC-24–29, 31, 32, 34 |
| React UI | Test-after, a few component tests | Vitest + RTL + MSW | AC-21, loading/empty/error states |
| E2E | Optional | Playwright | AC-01, 26, 23 smoke |
| Module boundaries | Set up with the scaffold | ESLint import restrictions | — |

Not test-first: Fastify/Drizzle wiring, Docker, styling. These have no rules to drive out.

## 8. Extensibility map

| [LATER] item | Seam that accommodates it | Rough effort |
|---|---|---|
| DMS sync, repeated sync (BR-L05) | `InventorySource` port. The seed CSV reader is the first adapter, and the domain classification pipeline is reused. `sync_run` already models one load per store. Add matching fields and a scheduler. | M (3–5 d) |
| GM / read-only roles (BR-L09) | `RequestContext` gains `role` + `storeIds[]`. `makeScopedRepos` takes a scope policy (`store_id = ANY($ids)`). `LogAction` checks a `canWrite(ctx)` policy. Add `role`/`dealer_group` tables. | S–M (2–3 d) |
| Transfers (BR-L03) | The action is already only a proposal (AR-06). A new `transfer` module and events; `in_stock_since` stays source-driven (BR-09). | M |
| Sold-vehicle history UI (BR-L14) | Data is retained. Add a scoped `status='sold'` query and route; `/vehicles/:id` already renders history. | S (0.5–1 d) |
| Price history (BR-L07) | A new insert-only `price_event` table using the same repository and trigger pattern. `action_event` is unchanged. | S–M |
| Analytics (MR-04–08) | Read-only queries over `action_event` snapshots, `activity_event` and `baseline_snapshot`, reusing the domain aging functions. New `analytics` feature on both sides. | M |
| Aging buckets / per-store threshold (BR-L01–02) | `ageVehicle` computes a bucket; the threshold comes from a policy lookup instead of one value. | S |
| Split into services | Module public entries and table ownership; required changes are listed in [ADR-0007](adr/0007-backend-modules.md) | L |
| Domain events | `ActivityLog` port → dispatcher once a second independent consumer exists ([ADR-0006](adr/0006-no-event-bus.md)) | S |
| Metrics, tracing, dashboards, alerting | Metrics: `onRequest`/`onResponse` hooks (prom-client `/metrics`). Tracing: OpenTelemetry Node SDK + `@fastify/otel` registered before the app, which propagates the existing request id. Dashboards/alerting: on top of JSON logs and metrics in the hosting platform. | S each |

## 9. Observability

- **Logs:** Fastify's built-in pino JSON logger.
  - `genReqId` reuses an incoming `x-request-id` or creates a UUID, and the API echoes it in the response header and in error bodies.
  - After auth, `request.log` is replaced by a child logger carrying `storeId` and `userId`.
  - **Redaction:** `req.headers.cookie`, `req.headers.authorization`, `res.headers["set-cookie"]`, `req.body.password`, `*.csrfToken`. Passwords, cookies and session IDs are never logged.
- **Security events** have a distinct, searchable `event` field:

| `event` | When | AC |
|---|---|---|
| `auth.login_failed` | Bad credentials or rate limit (identifier, IP; never the password) | AC-22 |
| `auth.unauthenticated` | A protected route was called without a valid session | AC-22 |
| `authz.cross_store_denied` | A scoped lookup found nothing, but the ID exists in another store. A narrow audit probe checks this after the 404 has been decided; the probe never returns data to the caller. Fields: `targetStoreId`, `resource`, `resourceId` | AC-23 |

- **Health:** `GET /health` runs `SELECT 1` and returns `200 {status:"ok"}`, or `503` with the error envelope (`INTERNAL`) if the DB is down or has not answered in 2 seconds. Compose uses it as the API healthcheck.
- **Errors:** one Fastify `setErrorHandler` maps errors to the envelope in §4 and logs 5xx at `error` level with the stack (server-side only).
- **Product instrumentation vs technical logs:** `activity_event` (MR-01) is domain data, written through the `ActivityLog` port into Postgres. Logs are operational, go to stdout, and are never read by product logic.

**Metrics and tracing (strategy)**

| Signal | MVP | Why | Added later by |
|---|---|---|---|
| Logs | Built (above) | One process on one machine: a request ID and JSON logs are enough to follow a request | |
| Metrics | Not built | No hosting target and no load target (OQ-25), so no number would drive a decision | `onRequest`/`onResponse` hooks and a prom-client `/metrics` route (§8) |
| Tracing | Not built | A single process has no calls between services to trace; the request ID already links the log lines of one request | OpenTelemetry Node SDK and `@fastify/otel`, which reuse the request ID (§8) |
| Alerting, dashboards | Not built | Nobody is on call for a local-only system | Built on logs and metrics in the hosting platform (§8) |

The trigger to add metrics and tracing is the first deployment to a shared environment or a second process.

## 10. Risks and what would change at scale

| Risk | Mitigation |
|---|---|
| A new route forgets scoping | Routes only receive scoped repos; the route-table and isolation-matrix tests fail for any unlisted route |
| Timezone or date-boundary bugs | One `toStoreDate` function; AC-03 tests a fixed instant across two timezones |
| Page-number pagination drifts if data changes | Data is static in the MVP (seed only) |
| Each list request reads the whole lot | Accepted at the assumed volume; revisit trigger in ADR-0011 |

**At scale:**
- Postgres Row-Level Security as a second isolation layer.
- Filtering, ordering and keyset pagination in the database, replacing ADR-0011.
- A materialized daily aging snapshot instead of per-request projection.
- Read replicas for analytics.
- A job runner for DMS sync.
- An event dispatcher or outbox when a second consumer appears.
- An external IdP (OIDC) replacing local passwords.

## 11. Design notes (not blockers)

- **"Labelled synthetic" (BR-20):** there is no data-model field for it. The seed `manifest.json` must declare `"synthetic": true` or the loader refuses, and the UI shows a "Synthetic data" badge (AC-14).
- **`dashboard_view` (MR-01):** recorded on each successful `GET /api/inventory`. Over-counting is harmless for "weekly active" (OQ-23).
- **`session` table:** infrastructure, not a domain entity, so data-model.md is unchanged.

## 12. How GenAI assisted the design

Claude Code (Anthropic) assisted the project from the specification through the design to the build. The project owner decided and approved; the assistant drafted, checked and implemented.

| Step | How GenAI was used | What kept it under control |
|---|---|---|
| Rules and scope | Drafted and cross-checked the business rules, glossary, acceptance criteria and open questions in `docs/domain/` | The pack was frozen on 2026-11-27. A missing or unclear rule goes to `open-questions.md`; the assistant must not invent it |
| Governing principles | Drafted the constitution and its amendments through the Spec Kit `constitution` step | Each amendment needs a stated reason, owner approval and a version change |
| Architecture options | Proposed the stack, module split, isolation approach and rejected alternatives, which became ADR-0001 to ADR-0013 | The owner approved the design. Decisions such as demo sign-in (ADR-0012) were the owner's, recorded on 2026-12-01 |
| Specs, plans, tasks | The Spec Kit steps (`specify`, `clarify`, `plan`, `tasks`, `analyze`, `implement`) produced and cross-checked these from the design and the constitution | `analyze` looks for gaps between spec, plan and tasks; each plan must check compliance with the constitution |
| Build | Implemented phases 1–12 from the plans | Tests named by AC ID, architecture checks, violation cases, hooks that lint each edit and run the checks on stop, and a gate before each phase |
| Review | `/code-review` agent review of each pull request for rules that need judgement | The owner decides the merge. A merge approval covers one run only |

**Limits that were applied**

- GenAI output is a draft. The constitution, the checks and the tests, not the assistant's confidence, decide whether it is accepted.
- Rules that can be wrong in only one direction (store isolation, append-only) were written test-first, so the tests set the requirement before the code existed.
- The mock never counts as proof of the backend. Criteria verified only against it are labelled "simulated".
