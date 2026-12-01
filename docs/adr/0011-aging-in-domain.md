# ADR-0011: Aging computed in the domain; no SQL projection

**Status:** Accepted, 2026-12-01. Supersedes ADR-0004.

**Context**
- Each business rule has one definition (constitution X). Two aging definitions existed: the TypeScript one in `packages/domain`, built and tested, and the SQL projection of ADR-0004, designed only. One had to be retired before the API is built.
- A store has several thousand vehicles (OQ-25). No load time target is defined.
- The mock, kept for frontend tests (ADR-0013), uses the TypeScript rules.

**Decision**
- `packages/domain` is the only definition of days in stock, aging, filters, list order and KPIs. The SQL projection is not built.
- Store-scoped queries limit rows by store and, for the list and facets, by status (BR-28). They compute nothing about days.
- The `inventory` module loads those rows and applies `ageVehicle`, `filterVehicles`, `orderVehicles`, `aggregate` and `deriveKpis`, then takes the page.
- Filters are applied in the domain only, so BR-31 also has one definition.
- Every consumer uses the same functions: the list, the KPIs, vehicle detail, `LogAction` and the seed baseline.
- `Clock` is injected, and `toStoreDate` stays the only timezone conversion (BR-05).
- `days_in_stock` is not stored.

**Alternatives**
- **SQL projection (ADR-0004):** filters, sorts and pages in the database and scales further, but rewrites tested rules, and the mock would keep a second definition.
- **Filtering in SQL, aging in TypeScript:** splits BR-31 between two places.

**Consequences**
- The rules are tested as pure functions, and the API tests check that routes use them.
- Each list request reads the store's whole lot. This is accepted at the assumed volume.
- **Trigger to revisit:** a load time target the API misses, or a lot far above several thousand vehicles. A new ADR would then move the definition to SQL and retire this one.
- Indexes follow the queries: `vehicle(store_id, status)`, `action_event(store_id, vehicle_id, created_at, id)`, `import_exception(store_id)` and `activity_event(store_id, created_at)`.
