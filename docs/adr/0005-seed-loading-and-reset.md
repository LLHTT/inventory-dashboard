# ADR-0005: Seed loading and development reset

**Status:** Accepted, 2026-11-28. The baseline is computed by the domain functions, not `agingProjection` (ADR-0011).

**Context**
- BR-15–22 require:
  - a one-time load from synthetic data,
  - all-or-nothing (AC-10),
  - only on an empty DB (AC-11),
  - every row stored as a vehicle or an import exception (AC-14),
  - one `sync_run` and one baseline per store (AC-33),
  - past action events allowed (BR-21).
- The reset is development-only and unreachable from the app (AC-12).
- OQ-06 leaves the seed format to design.

**Decision**
- **Format:**
  - `seed/manifest.json` (`synthetic: true`, required)
  - `stores.json` (stores, timezones, users with dev passwords hashed at load)
  - `inventory/<store>.csv` (DMS-export-like: one row per vehicle, ISO dates)
  - `action-events.json` (past events with snapshot fields)
- **Loader:** CLI `pnpm --filter api seed`, use case `LoadSeed`.
  1. Refuse unless every domain table is empty. No override flag (BR-19).
  2. Parse and classify with pure domain functions: status map, date formats from config, price, `vin_flag` per store, `dq_codes`.
  3. In **one transaction**, insert stores, users, vehicles (with `raw_row`), import exceptions (`UNPARSEABLE_ROW`, `STORE_MISMATCH`), `sync_run` (`finished_at` = clock at commit), baseline (computed through `agingProjection`, ADR-0004) and past events.
  4. Any error rolls back the whole transaction.
- **Reset:** CLI `pnpm --filter api db:reset`.
  - It runs only if `APP_ENV === "development"` exactly; otherwise it exits 1 and changes nothing.
  - It runs `TRUNCATE … RESTART IDENTITY CASCADE`.
  - It lives in the `seed` module and is run from `src/cli/`. A lint rule stops `app/` and other modules from importing it.
- **Compose:** the API entrypoint runs `migrate`, then `seed` (a refusal is logged and is not fatal), then `serve`.

**Alternatives**
- **SQL dump:** skips the classification path, so BR-23–27 wouldn't be exercised.
- **Seed on API boot inside the server:** mixes CLI concerns into the app.
- **Reset as an admin endpoint:** forbidden by BR-22.

**Consequences**
- The CSV reader becomes the first adapter of the `InventorySource` port, so DMS sync (BR-L05) reuses the classification pipeline.
- Seed data must cover every AC edge case (OQ-29).
