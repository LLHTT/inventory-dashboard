# Intelligent Inventory Dashboard

A store manager sees aging vehicle inventory and logs actions on it (MVP).

A React web app, a Fastify API and a PostgreSQL database, run on your own machine with Docker.

## For demonstration only

- All stores, people, vehicles and VINs are synthetic.
- **Sign-in is mocked** ([ADR-0012](docs/adr/0012-demo-sign-in.md)): anyone who can reach the app can sign in with a published password. Sessions and store isolation are enforced by the server.
- The setup serves plain HTTP with published development secrets, to this machine only. **Do not expose it or put real data in it.** Hosting is out of scope.

## Run

Needs Git, Docker with the Compose plugin (`docker compose`; Docker Desktop, or Colima with `colima start`) and network access.

```sh
docker compose up
```

The first run downloads the images and builds the app. When the three services are healthy, open <http://127.0.0.1:8080> and sign in:

| Sign-in name | Password | Store |
|---|---|---|
| `manager.a` | `demo-password` | Northside Motors |
| `manager.b` | `demo-password` | Harbor Auto |

The password is not a secret and protects nothing.

| To | Do |
|---|---|
| Stop | Press Ctrl+C, or `docker compose down`. The data is kept |
| Start again with fresh data | `docker compose down --volumes`, then `docker compose up`. This deletes every logged action |
| Run changed source | `docker compose up --build` |
| Use other ports | Set `WEB_PORT` (8080) or `DB_PORT` (5432), in the shell or in `.env` |
| Avoid a network clash | Set `PROXY_SUBNET` (`172.31.250.0/24`) and `PROXY_ADDRESS` (`172.31.250.10`) together |

## What to expect

- **The data is a one-time load** of synthetic vehicles ("last synced at" is the time of that load). Nothing syncs it again.
- **Days in stock follow the real date.** The data was written for 27 November 2026, so every vehicle grows older, and more become aging. After 15 December 2026, the row meant to show a future entry date is no longer in the future.
- **Logged actions are kept in the database** until you remove its volume. The log is append-only.
- A session ends after 8 hours without a request. A visible screen refreshes itself every minute. Each sign-in name allows 5 attempts in 15 minutes from one address; restarting the API clears the count.

## Develop

| Need | Detail |
|---|---|
| Node.js | 22.22.2 or later in the 22 line. [`.nvmrc`](.nvmrc) names one such version; with nvm, run `nvm install` in the repository |
| pnpm | 12.23.0: `npm install -g pnpm@12.23.0`, run under that Node version |

1. `pnpm install`
2. `cp .env.example .env`
3. `docker compose up -d --wait db`
4. `pnpm --filter api db:migrate`
5. `pnpm --filter api seed` (refuses unless the database is empty)
6. `pnpm --filter api start`, and in a second terminal `pnpm dev`

Open the address that `pnpm dev` prints, normally <http://localhost:5173>. It passes `/api` to the API on `PORT` (3000), from the shell or `.env`; `API_PORT` overrides it for `pnpm dev`. If port 5432 is taken, set `DB_PORT` in `.env` and use the same port in `DATABASE_URL`.

To reload the data, first empty the database: `APP_ENV=development pnpm --filter api db:reset`. The reset refuses any other `APP_ENV` (a value in `.env` counts), and names the database it empties.

The install, build and tests were verified on macOS (Apple Silicon) and in CI on Linux. Windows is not verified.

## Checks

Before the browser tests, download the test browser once: `pnpm exec playwright install chromium` (on Linux, add `--with-deps`).

| Command | Runs | Needs Docker |
|---|---|---|
| `pnpm check` | Types, lint, architecture rules, unit to integration tests, acceptance coverage, and that a production build holds no mock | No |
| `pnpm test:e2e` | Browser, accessibility and keyboard tests of the app on the mock; uses port 4173 | No |
| `pnpm test:visual` | Screens against the approved images; uses port 4174 | Yes |
| `pnpm test:api` | Backend tests against the database, which must be running (`docker compose up -d --wait db`) | Yes |
| `pnpm test:smoke` | Journeys J1 and J2 against containers and a database of its own, removed afterwards; uses ports 8089 and 5489 (`SMOKE_WEB_PORT`, `SMOKE_DB_PORT`) and the network `172.31.252.0/24` (`SMOKE_PROXY_SUBNET` and `SMOKE_PROXY_ADDRESS`, set together) | Yes |
| `pnpm check:violations` | Proof that each check rejects a violation; takes 10 minutes or more, needs the database running, uses the ports above, and edits files while it runs, then restores them | Yes |

## Test status

- `pnpm test:api` verifies against the backend every criterion that a server can enforce: 31 in all ([list](docs/backend-plan.md#acceptance-coverage)). AC-10, 11, 12 and 33 are verified there only.
- The web app's tests run against a [mock](packages/mock-api/README.md). A criterion verified there is labelled **simulated**: it shows how the interface behaves, not that a server enforces the rule.
- `pnpm test:smoke` shows the two main journeys on the real system.

## AI Collaboration Narrative

Claude Code (Anthropic) assisted from the specification through the design to the build. The assistant drafted and implemented; the project owner decided and approved.

### Strategy for guiding the assistant

| Means | What it does |
|---|---|
| A frozen [knowledge pack](docs/domain/) with rule and criterion IDs | Gives the assistant one source of truth. A missing rule becomes an [open question](docs/domain/open-questions.md), not a guess |
| A [constitution](.specify/memory/constitution.md) | States the non-negotiable rules that override any spec, plan or task |
| [Design](docs/system-design.md) and [decision records](docs/adr/) before code | Fix the architecture and record the rejected alternatives |
| Spec Kit, one [phase](specs/) at a time | Specify, plan, tasks and analysis come before implementation, with an approval stop before the code is written |

### Verifying and refining the output

| Step | How |
|---|---|
| While editing | A hook lints each changed file, and another runs `pnpm check` before the assistant can finish |
| Before the code | An analysis step looks for gaps between spec, plan and tasks |
| Tests | Business rules and store isolation are test-first. Each test that covers a criterion starts with its ID |
| Checks of the checks | `pnpm check:violations` proves that each check rejects a deliberate violation |
| Review | An agent code review of each phase. Its findings are fixed, or left open with a reason in the phase's `evidence.md` |

Examples of output that needed correction:

- The data quality panel showed the raw row of a store mismatch, which exposed another store's name, stock number, VIN and price. The API now withholds that content (BR-43).
- Review of the sign-in phase found that, with a secure cookie, sign-in answered 200 and the user stayed signed out. It now fails and says why ([evidence](specs/009-phase-9-sessions-isolation/evidence.md)).
- The same review found that parallel requests could lose the CSRF token secret. It is now created at sign-in.

### Ensuring final quality

- CI must pass, and the project owner decides on each merge.
- No check may be disabled or weakened to make a change pass.
- Results verified only against the mock are labelled **simulated**.
- Each phase records what was run, what was not verified and which findings remain open.

## Documents

| Topic | Document |
|---|---|
| Backend scope, phases, test layers | [Backend plan](docs/backend-plan.md) |
| Frontend scope, phases, test layers | [Frontend plan](docs/frontend-plan.md) |
| Architecture, API, folder structure (whole system) | [System design](docs/system-design.md) |
| Decisions | [Architecture decision records](docs/adr/) |
| Domain | [Business rules](docs/domain/business-rules.md), [glossary](docs/domain/glossary.md), [data model](docs/domain/data-model.md), [actions](docs/domain/actions.md), [metrics](docs/domain/metrics.md), [acceptance tests](docs/domain/acceptance-tests.md), [open questions](docs/domain/open-questions.md) |
| Design system | [Design system](docs/design-system/README.md) |
| The mock of the frontend tests | [Mock API](packages/mock-api/README.md) |
| Project principles | [Constitution](.specify/memory/constitution.md) |
