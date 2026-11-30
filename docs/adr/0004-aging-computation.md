# ADR-0004: Aging computation — store date in the domain, one aging projection in SQL

**Status:** Accepted, 2026-11-28. The SQL projection is deferred with the backend (ADR-0009).

**Context**
- **What must use the same definition:** BR-05 requires one function for days in stock, using `store.timezone`. The list (BR-28–31), the KPIs over the filtered set (BR-32–38), the AR-02 check, the action snapshot (MR-03) and the baseline (MR-02) must all agree.
- **Query needs:** the list needs server-side filtering, sorting and pagination over several thousand rows per store (OQ-25).
- **Policy:** the threshold is config (BR-07), not data.

**Decision**
- **Timezone stays in the domain (pure TS).** `toStoreDate(instant, tz)` and `storeToday(tz, now)` are the only timezone code. The same function also serves AR-04 (`currentAction`) and seed timestamps. `Clock` is injected, so tests fix the instant (AC-03).
- **Aging arithmetic lives in SQL, defined once.** `agingProjection(today, threshold)`, in `modules/inventory/infrastructure`, is a Drizzle `sql` fragment that adds:
  - `days_in_stock = $today - in_stock_since`
  - `is_aging = status='in_stock' AND in_stock_since IS NOT NULL AND days > $threshold` (BR-06)
  - `aging_start_date = in_stock_since + $threshold + 1` (BR-08)
- **Every consumer selects through the projection:** the list page, the KPI aggregate (same CTE and filters as the list), vehicle detail, `LogAction`, and the seed baseline. Nothing else computes days.
- **Filters push down:** the days range becomes an `in_stock_since` range (`<= today - min`, `>= today - max`), which excludes nulls (BR-31).
- **Sort:** `is_aging DESC, days DESC NULLS LAST, id`, then `LIMIT 50 OFFSET n`.
- **KPI finishing in the domain:** `deriveKpis` turns raw aggregates into percentages and averages, returning null when the denominator is 0 (AC-19, AC-20).
- **Indexes:**
  - `vehicle(store_id, status, in_stock_since)`
  - `vehicle(store_id, make, model)`
  - partial `vehicle(store_id) WHERE cardinality(dq_codes) > 0`
  - `action_event(store_id, vehicle_id, created_at, id)`
  - `import_exception(store_id)`
  - `activity_event(store_id, created_at)`

**Alternatives**
- **All in the application** (load every unsold row, then filter, sort and aggregate in TS): simplest to unit test, but it loads the full lot per request and keeps pagination in memory.
- **A DB view or SQL function:** a view can't take the threshold or today as parameters. A function hides the definition from the TS code review and needs migrations to change.
- **Storing `days_in_stock`:** goes stale daily, and data-model.md forbids it.

**Consequences**
- The list and KPIs can't disagree, because they share one CTE.
- The rule is visible in one TS file.
- Aging is checked by integration tests (AC-01, 04, 06, 16, 18, 19), not pure unit tests.
- Buckets or a per-store threshold (BR-L01/02) extend the same projection.
