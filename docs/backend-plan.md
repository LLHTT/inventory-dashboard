# Backend Delivery Plan

Status: **approved**, 2026-12-01 (owner decisions in §1 and §2). Phases 7 and 8 built.

The delivery builds the backend of [`system-design.md`](system-design.md) and connects the delivered web app to it. This plan holds the order of work and what the design leaves open. Where the design or an ADR already covers something, this plan links to it.

## 1. Governance changes

| Change | Reason |
|---|---|
| Constitution 1.5.0: Delivery Scope moves from the frontend to the backend | The earlier scope forbade building the backend. Principle II keeps the mock reset out of real builds, VII lists the criteria still untested, X names ADR-0011, XI exempts the seed tool |
| [ADR-0011](adr/0011-aging-in-domain.md): aging in the domain only | Principle X required one definition before the API is built |
| [ADR-0012](adr/0012-demo-sign-in.md): demo accounts with real server sessions and isolation | Settles the open question of `system-design.md` §5.1 |
| [ADR-0013](adr/0013-mock-for-frontend-tests.md): the mock stays for frontend tests | Frontend tests depend on it |
| Update `system-design.md`, `frontend-plan.md` §5, `CLAUDE.md`, `README.md` and the `run-phase` skill | Keeps the sources of truth accurate |

## 2. Decisions

| Topic | Decision | Detail |
|---|---|---|
| Sign-in | Seeded demo accounts; sessions, CSRF, sign-in limit and store isolation enforced by the server | ADR-0012, ADR-0002, ADR-0003 |
| Aging, filters, order, KPIs | `packages/domain` only; SQL limits rows by store and status | ADR-0011 |
| Mock | Frontend tests only | ADR-0013 |
| API contract | Unchanged, except idempotency (§5) | `packages/contracts` |
| Tooling | Free tools only. No service beyond PostgreSQL | Constitution IX |

## 3. Scope

| In | Out |
|---|---|
| Fastify API with modules `auth`, `inventory`, `actions`, `seed` (ADR-0007) | Real authentication |
| PostgreSQL schema, migrations, constraints, append-only triggers | Hosting and deployment |
| Seed loader and development reset (BR-15 to BR-22) | [LATER] items (constitution VIII) |
| Idempotency of action logging | Metric calculation (MR-04 to MR-08) |
| Logs, request IDs, security events, health (`system-design.md` §9) | Metrics, tracing, alerting |
| Docker Compose run; web app switched to the API | A load time target (OQ-25) |

## 4. Structure and data

The layout, module rules and API are in `system-design.md` §4 and §7. Additions:

| Item | Rule |
|---|---|
| Domain entry points | `@inventory/domain` exposes `shared`, `inventory` and `actions` separately, so a check can hold each module to the shared folder and its own |
| Running TypeScript | The API and CLI run through `tsx`; workspace packages ship source |
| Dependencies | Fastify and the plugins of ADR-0002, `fastify-type-provider-zod`, Drizzle ORM and Kit, `pg`, `tsx`. Versions are pinned and approved at each phase gate |
| Configuration | The API reads and validates `config/app.config.json` at start and fails fast |
| Secrets | None committed. `.env.example` lists the variables of `system-design.md` §7 with development values |
| Dates and money | `date` columns are read as `YYYY-MM-DD` text, never as JavaScript dates, which shift with the process time zone. `numeric` values are converted to numbers in the repository |
| Vehicles | The application never changes or deletes them (data model) |
| Seed files | The `seed/` files of ADR-0005 hold the same synthetic cases as the mock. A test compares their rows, so the two cannot drift |
| Clock | The API uses the real time through the `Clock` port; tests inject a fixed instant. Days in stock of the seed therefore advance, unlike in the mock |

## 5. API behaviour

The contracts and the route registry are the specification. The API MUST also match the behaviour the web app was built against:

| Case | Behaviour |
|---|---|
| Check order | Session, then CSRF, then input |
| Body that is not JSON, unknown or repeated query parameter | `VALIDATION` |
| `POST` action | Code check (`INVALID_ACTION_CODE`) before the vehicle lookup, then `NOT_FOUND`, then `VEHICLE_NOT_AGING` |
| Unknown user or wrong password | The same `INVALID_CREDENTIALS` answer |
| Sign-in limit | 5 attempts in 15 minutes per IP and sign-in name; refused attempts are not counted. Behind the proxy, the API trusts the proxy's client address only |
| Session | 8 idle hours, renewed by each request |
| Blank note | Stored as no note |
| Health | `GET /api/health`, without a session; `503` when the database is down |

**Idempotency** (`system-design.md` §4), added in Phase 11:

| Point | Rule |
|---|---|
| Header | `Idempotency-Key`, optional, unique per user, stored with the event |
| Same key and content (vehicle, code, note) | `201` with the original event, also if the vehicle no longer ages |
| Same key, other content | `409` with the new code `IDEMPOTENCY_CONFLICT`; nothing is created |
| Concurrent requests | A database uniqueness constraint decides; one event results |
| Web app and mock | The form sends one key per submission and keeps it while the same content is retried. The mock implements the same rule |
| Documents | `data-model.md` and `system-design.md` record the key and the code |

## 6. Testing

Business rules and store isolation are test-first. Framework and setup code is tested after.

| Layer | Tool | Covers | Command |
|---|---|---|---|
| Domain | Vitest | Rules, already built | `pnpm test` |
| API unit | Vitest | Use cases with fake ports, configuration | `pnpm test` |
| API integration | Vitest + `app.inject` + PostgreSQL `inventory_test`, truncated before each test, run serially | Repositories, routes, isolation, append-only, seed and reset | `pnpm test:api` (needs Docker) |
| Frontend | As in the frontend plan §6, against the mock | Screens | `pnpm test`, `pnpm test:e2e`, `pnpm test:visual` |
| Real stack smoke | Playwright against Docker Compose | Journeys J1 and J2 | Added in Phase 12 |

`pnpm check` keeps running without Docker, because an agent cannot finish while it fails. `pnpm test:api` is a separate command that CI requires.

Isolation: from Phase 9 a route-table test requires every route outside the allowlist to answer 401 without a session. Every new protected route joins the isolation tests (`CLAUDE.md`).

### Acceptance coverage

A criterion is verified for the backend only by a test under `apps/api`. Phase 7 extends the coverage check:

- `quality/ac-pending-api.json` lists the criteria below; each phase removes its own, and the list MUST be empty after Phase 11.
- Tests under `apps/api` do not say "(simulated)". Mock tests keep the label.
- AC-10, 11, 12 and 33 have no frontend test: only a backend test counts for them. For the other criteria, a backend test counts only toward the backend list.

| Phase | Criteria to verify against the backend | Count |
|---|---|---|
| 8 | AC-10, 11, 12, 33 | 4 |
| 9 | AC-22 | 1 |
| 10 | AC-01, 02, 04, 06, 13, 14, 16, 17, 18, 19, 20, 32, 35 | 13 |
| 11 | AC-08, 09, 23, 24, 25, 26, 27, 28, 29, 30, 31, 34, 36 | 13 |
| Not listed | AC-03, 05, 07, 15 are verified by domain unit tests of the code the API runs. AC-21 is screen formatting | 5 |

AC-36 is verified in the API for unchanged order and KPIs; the refresh without a reload stays a frontend test. AC-22 is repeated for each route added later.

## 7. Checks and review

- Each new check gets a violation case in `quality/violations/cases.js`.
- New architecture rules: module imports through `index.ts` in the directions of ADR-0007; layers point inward; only repositories and the `seed` tool reach the database; each module queries only its own tables; `app/` and other modules never import `seed`; `web` never imports `apps/api`.
- Table ownership that no tool can check is covered by review.
- CI gains a PostgreSQL job for `pnpm test:api`, and the `ci` job requires it.
- A violation case that needs the database gives the violation jobs PostgreSQL too.
- `CODEOWNERS` gains the Compose, database and migration configuration.
- The pull request template, agent review and the owner's merge decision stay.

### Violation check time

Before the backend, the slower of the two violation jobs took 7.7 of its 10 minutes (CI on `main`, 2026-12-01). Most of it is cases that rerun the whole `pnpm test` suite, so the time grows with the suite. Phase 7 makes these changes:

| Change | Rule |
|---|---|
| Targeted test cases | A `pnpm test` violation runs only the test files that must fail, and still requires the expected failure. The runner accepts the narrowed command, and its first run without violations stays the full `pnpm check` |
| Third job | The violation cases are split three ways in CI |
| Time budget | Each CI job stays under 8 minutes. Every phase records the job times in its `evidence.md`; a job over budget is fixed in that phase |
| Static first | A backend violation uses a check that needs no database where one can prove the rule |

No violation case is skipped or run only for some pull requests. The runner and its cases are protected paths, so the owner reviews these changes.

## 8. Phases

Each phase goes through Spec Kit (specify, plan, tasks, implement) with `/run-phase N`, and ends with CI passing. Numbers continue from the frontend plan. A phase starts after the previous one is merged.

| Phase | Delivers | Done when |
|---|---|---|
| 7. API guardrails | `apps/api` skeleton, Compose database, Drizzle migration tooling, `pnpm test:api`, CI database job, architecture rules, domain entry points, backend coverage tracking, the violation time changes of §7, and a thin slice: `GET /api/health` with `SELECT 1` | The slice passes in CI, `503` is tested, a deliberate violation of each new check fails, and each CI job takes under 8 minutes |
| 8. Database and seed | All tables, composite foreign keys, count check, append-only triggers, password hashing, seed files, loader, development reset | AC-10, 11, 12 and 33 pass; direct SQL update and delete of the log tables fail; reload works after a reset |
| 9. Sessions and isolation | Login, logout, me, config, session store, CSRF, sign-in limit, request context, scoping base, error envelope, request IDs, redacted logs, security events, route-table test, `login` activity | AC-22 passes; no password, cookie or token appears in logs |
| 10. Inventory reads | Inventory, facets, data quality, `CurrentActions` port, `dashboard_view` activity | The Phase 10 criteria pass, and the three routes are in the isolation tests |
| 11. Vehicle and actions | Vehicle detail, history, `LogAction`, idempotency in API, mock and form, cross-store audit probe, complete isolation matrix | The Phase 11 criteria pass, and `quality/ac-pending-api.json` is empty |
| 12. Connect and release | Web app on the API, `mock` mode for frontend tests, API and nginx containers (migrate, seed if empty, serve), development proxy, mock-free build check, real stack smoke, README | A clean clone starts with `docker compose up`, J1 and J2 pass against it, and the production build holds no mock |

### Input for each phase

`/run-phase N` gives Spec Kit the phase's row, these sections and the documents named.

| Phase | Sections | Design and decisions |
|---|---|---|
| 7 | §4, §6, §7 | `system-design.md` §2, §4, §7; ADR-0001, 0007 |
| 8 | §4, §6 | `system-design.md` §3.3; ADR-0005, 0011, 0012; `data-model.md`, `business-rules.md` |
| 9 | §5, §6 | `system-design.md` §3.4, §5, §9; ADR-0002, 0003, 0006, 0012 |
| 10 | §5, §6 | `system-design.md` §3.5, §4; ADR-0010, 0011 |
| 11 | §5, §6 | `system-design.md` §3.6, §4, §5; ADR-0003, 0010; `actions.md` |
| 12 | §4, §6, §7 | `system-design.md` §3.2, §6, §7; ADR-0013 |

### Before Phase 7

1. The changes of §1 are merged into `main`.
2. Docker runs (`colima start`) and Node matches `.nvmrc`.
