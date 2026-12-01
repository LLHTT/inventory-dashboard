# Intelligent Inventory Dashboard

A store manager sees aging vehicle inventory and logs actions on it (MVP).

The frontend is delivered and runs on a mock API. The backend is being built ([backend plan](docs/backend-plan.md)): so far it has the database, sign-in and the dashboard's read routes, and **the app does not use it yet**.

## Mocked data

- All stores, people, vehicles and VINs are synthetic.
- The [mock API](packages/mock-api/README.md) runs in your browser and gives **no security or data integrity guarantee**. Anyone using the browser can read and change its data and bypass its checks.

## Prerequisites

| Need | Detail |
|---|---|
| Git | To clone the repository |
| Node.js | 22.22.2 or later in the 22 line. [`.nvmrc`](.nvmrc) names one such version; with nvm, run `nvm install` in the repository |
| pnpm | 12.23.0: `npm install -g pnpm@12.23.0`, run under that Node version |
| Network access | To download the dependencies |

The install and start commands were verified on macOS (Apple Silicon). CI runs the install, build and tests on Linux. Windows is not verified.

## Run

Clone the repository, then run these two commands in its root:

```sh
pnpm install
pnpm dev
```

Open the address that `pnpm dev` prints, normally <http://localhost:5173>, and sign in with a demo account. If another program uses that port, the app takes the next one. A second copy started from the same folder is refused and shows the address of the first.

The mock needs a service worker. It does not start on a network address over plain HTTP, or in a browser window that blocks service workers.

## Demo accounts

| Sign-in name | Password | Store |
|---|---|---|
| `manager.a` | `demo-password` | Northside Motors |
| `manager.b` | `demo-password` | Harbor Auto |

The password is not a secret and protects nothing.

## What to expect

- **Logged actions stay in your browser.** A refresh, including the automatic one, shows only changes made in the same browser. Another browser or computer does not see them. Each address, including the port, keeps its own sign-in and actions, so those made on one port do not appear on another.
- **The business date is fixed.** Logged actions are dated from 27 November 2026, 1:00 PM EST, which Harbor Auto shows as 10:00 AM PST. Each later action is dated just after the latest one, not at your clock's time. Days in stock do not advance.
- **Sessions follow real time.** A session ends after 8 hours without a request. While a signed-in screen is visible and the computer is awake, it refreshes itself every minute and so stays signed in. Each sign-in name allows 5 attempts in 15 minutes.
- **To start again**, run `inventoryMock.reset()` in the browser's developer tools console. It removes the mock data this browser holds for the current address, signs you out and reloads. [More demo controls](packages/mock-api/README.md#demo-controls) force delays and errors.

## Backend (in progress)

Needs Docker with the Compose plugin (`docker compose`). After `pnpm install`:

```sh
docker compose up -d --wait db
pnpm test:api
```

To start the API, copy `.env.example` to `.env` (it holds the development settings, among them the session secret), run `pnpm --filter api start` and open <http://127.0.0.1:3000/api/health>. If port 5432 is taken, set `DB_PORT` in `.env` and use the same port in `DATABASE_URL`.

To load the synthetic data into the database:

1. `pnpm --filter api db:migrate`
2. `pnpm --filter api seed` (refuses unless the database is empty)

To reload, first empty it: `APP_ENV=development pnpm --filter api db:reset`. The reset refuses any other `APP_ENV`. A value in `.env` counts. The web app does not read this database yet.

## Checks

Before `pnpm test:e2e` or `pnpm check:violations`, download the test browser once: `pnpm exec playwright install chromium` (on Linux, add `--with-deps`).

| Command | Runs | Needs Docker |
|---|---|---|
| `pnpm check` | Types, lint, architecture rules, unit to integration tests, acceptance coverage | No |
| `pnpm test:e2e` | Browser, accessibility and keyboard tests on the production build; uses port 4173 | No |
| `pnpm test:visual` | Screens against the approved images; uses port 4174 | Yes |
| `pnpm test:api` | Backend tests against the database, which must be running | Yes |
| `pnpm check:violations` | Proof that each check rejects a violation; takes about 5 minutes, needs the database running, uses ports 4173 and 4174, and edits files while it runs, then restores them | Yes |

Docker can be Docker Desktop or Colima (`colima start`).

## Test status

Every acceptance criterion verified against the mock in place of the backend is **simulated**: it shows how the interface behaves, not that a server enforces the rule.

`pnpm test:api` verifies against the backend AC-01, 02, 04, 06, 10 to 14, 16 to 20, 22 (for the routes built so far; the action route comes in Phase 11), 32, 33 and 35. AC-10, 11, 12 and 33 are verified there only. The rest of the backend criteria are pending ([list](quality/ac-pending-api.json)).

## Documents

| Topic | Document |
|---|---|
| Backend scope, phases, test layers | [Backend plan](docs/backend-plan.md) |
| Frontend scope, phases, test layers | [Frontend plan](docs/frontend-plan.md) |
| Architecture, API, folder structure (whole system) | [System design](docs/system-design.md) |
| Decisions | [Architecture decision records](docs/adr/) |
| Domain | [Business rules](docs/domain/business-rules.md), [glossary](docs/domain/glossary.md), [data model](docs/domain/data-model.md), [actions](docs/domain/actions.md), [metrics](docs/domain/metrics.md), [acceptance tests](docs/domain/acceptance-tests.md), [open questions](docs/domain/open-questions.md) |
| Design system | [Design system](docs/design-system/README.md) |
| Mock accounts, controls and data | [Mock API](packages/mock-api/README.md) |
| Project principles | [Constitution](.specify/memory/constitution.md) |
