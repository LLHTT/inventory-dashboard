# ADR-0003: Data access and store isolation in one layer

**Status:** Accepted, 2026-11-28

**Context**
- Constitution V and BR-40 require every read and write to be limited to the user's store, enforced on the server.
- Constitution II requires action events to be append-only.
- Cross-store leakage is a critical defect, and isolation must be tested against direct-ID requests (AC-23).

**Decision**
- **One request context.** The auth `preHandler` builds `RequestContext {userId, storeId, storeTz}` from the session. Only `/auth/login` and `/health` are allowlisted to skip it.
- **One scoped data layer.** Each request calls `makeScopedRepos(db, ctx.storeId)`, which assembles each module's repositories on a shared scoping base (ADR-0007).
  - Every query appends `store_id = $ctx`.
  - No method accepts a store ID.
  - Routes and use cases never receive the raw `db`.
- **Lookups by ID** use `id AND store_id`. A miss returns **404**, never 403, so the other store's records stay hidden. An audit probe, used only for the log, emits `authz.cross_store_denied`.
- **Writes** take `store_id`/`user_id` only from `ctx`. Composite FKs `(vehicle_id, store_id)` and `(user_id, store_id)` reject mismatches inside the DB.
- **Append-only:** repositories expose only `insert`/`list` for `action_event` and `activity_event`. A `BEFORE UPDATE OR DELETE` trigger raises. The API has no PUT, PATCH or DELETE routes.

**Alternatives**
- **Postgres Row-Level Security:** strong, but needs per-transaction `SET LOCAL` with pooled connections which adds complexity. Kept as the scale step.
- **Checks in each route:** easy to forget, and hard to test exhaustively.

**Consequences**
- Isolation is tested in one place:
  - a route-table test (AC-22: every non-allowlisted route requires a session),
  - an isolation matrix (AC-23: managers A and B against each other's IDs on every route),
  - AC-17/AC-09 for the shared-VIN case,
  - AC-30 for append-only.
- For GM roles later (BR-L09), the scope becomes a policy (`store_id = ANY(...)`). Callers stay unchanged.
