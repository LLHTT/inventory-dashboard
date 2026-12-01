# Research: Phase 7 API Guardrails

## R1. Where the violation time goes

| CI run | `checks` | `violations (1)` | `violations (2)` |
|---|---|---|---|
| 46601278440, PR, phase 6 | 139 s | 392 s | 352 s |
| 46603730194, `main` | 121 s | 389 s | 464 s |
| 46610071254, PR, backend plan (last PR before this phase) | 157 s | 408 s | 531 s |

11 cases run the whole `pnpm test` suite.

- **Decision**: narrow those 11 to their files, then split three ways ([backend plan](../../docs/backend-plan.md) §7).
- **Alternatives**: a longer timeout (refused by the owner); caching builds for browser cases (more moving parts; revisit only if over budget).

## R2. Narrowed commands

| Case | Test files |
|---|---|
| C-17 | the violation files themselves |
| C-27 | `apps/web/test/ui/Table.test.tsx` |
| C-28 | `apps/web/test/contrast.test.ts` |
| C-30 | `apps/web/test/ui/StateView.test.tsx` |
| C-31 (gallery) | `apps/web/test/gallery.test.tsx` |
| C-33, C-34, C-35 | `packages/mock-api/test/routeTable.test.ts` |
| C-38 | `packages/mock-api/test/config.test.ts` |
| C-39 | `apps/web/test/screens.test.tsx` |
| C-43 | `apps/web/test/actionForm.test.tsx` |

- **Decision**: the runner accepts `pnpm test` followed only by paths ending in `.test.ts`, `.test.tsx` or `.test.js`. Options such as `-t` or `--passWithNoTests` are refused.
- **Rationale**: a narrowed command cannot change what counts as a failure. A path that matches nothing prints none of the expected text, so the case fails.

## R3. Database in tests and CI

- **Decision**: CI and developers use the same Compose service (`docker compose up -d --wait db`). The health check connects over TCP to `inventory_test`, so it passes only after the init script ran.
- **Alternative**: a CI `services:` block; it would define the database twice and skip the init script.
- Backend tests read `TEST_DATABASE_URL`, never `DATABASE_URL`, default to the Compose test database, and refuse a database whose name does not end in `_test`. Later phases truncate this database.

## R4. Health

- **Decision**: `SELECT 1` through a `pg` pool, bounded to 2 seconds; the pool has an error listener, so a dropped idle connection does not stop the process. 503 uses the error envelope with `INTERNAL` and Fastify's request ID.
- **Alternative**: a new body or error code; it would change the contracts (backend plan §2).
- The failure cases use a closed port and a server that never answers, so they need no database and run in `pnpm test`. The success case runs in `pnpm test:api`.

## R5. Table ownership

- **Decision**: one schema file per owner, `shared/db/schema/<module>.ts`; a module may import only its own.
- **Limit**: raw SQL naming another table is not detected; review covers it (backend plan §7).

## R6. Skeleton

- No module folders, domain dependency, type provider, plugins or policy file reading yet (spec A-01, A-02, A-06).
- The server listens on `127.0.0.1`; Phase 12 changes this for the container.
- `drizzle-kit` brings older `esbuild` versions. It is a development tool and serves nothing.
