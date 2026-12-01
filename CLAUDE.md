# Intelligent Inventory Dashboard

A store manager sees aging vehicle inventory and logs actions on it (MVP).

The frontend and backend are delivered (phases 1–12). The app runs on the API; the mock serves frontend tests only (ADR-0013).

@.specify/memory/constitution.md

## Where to look

| Need | File |
|---|---|
| Architecture, API, folder structure | `docs/system-design.md` |
| Delivery scope, phases, test layers | `docs/backend-plan.md` |
| Frontend structure and tests | `docs/frontend-plan.md` |
| Design system | `docs/design-system/` |
| Why a decision was made | `docs/adr/` |
| Business rules, terms, entities | `docs/domain/business-rules.md`, `glossary.md`, `data-model.md` |
| Actions and metrics | `docs/domain/actions.md`, `metrics.md` |
| Acceptance criteria | `docs/domain/acceptance-tests.md` |
| Unresolved questions | `docs/domain/open-questions.md` |
| Running the system, demo accounts | `README.md` |
| The mock of the frontend tests | `packages/mock-api/README.md` |

## UI

- Before UI work, read `docs/design-system/rules.md`.
- Never disable or skip a check to make it pass.

## Testing

- Business rules and store isolation are test-first. UI and framework setup are tested after.
- Every test that covers a criterion starts with its ID: `it('AC-19: …')`.
- Add every new protected route to the isolation tests.
- Label criteria verified against the mock as simulated. AC-10, 11, 12 and 33 count only from tests under `apps/api`.

## Commands

Node 22.22.2 or later in the 22 line is required (`nvm use` reads `.nvmrc`). After installing, get the test browser once: `pnpm exec playwright install chromium`. Docker can be Docker Desktop or Colima (`colima start`).

| Command | Purpose |
|---|---|
| `pnpm install` | Install dependencies |
| `docker compose up` | Run the whole system at port 8080 |
| `pnpm dev` | Start the web app on the local API |
| `pnpm build` | Build the production app |
| `pnpm test` | Run unit, contract, component and integration tests |
| `pnpm check` | Typecheck, lint, architecture checks, tests, AC coverage |
| `pnpm test:e2e` | Browser, accessibility and keyboard tests on the production build |
| `pnpm test:visual` | Compare the screens with the approved images (needs Docker) |
| `pnpm test:visual:update` | Rewrite the approved images, only for an intended change (needs Docker) |
| `docker compose up -d --wait db` | Start the local database |
| `pnpm test:api` | Run the backend tests against the database (needs Docker) |
| `pnpm test:smoke` | Run J1 and J2 against the containers (needs Docker) |
| `pnpm --filter api start` | Start the API; first copy `.env.example` to `.env` |
| `pnpm --filter api db:generate` | Generate a migration from the schema |
| `pnpm --filter api db:migrate` | Apply the migrations |
| `pnpm --filter api seed` | Load the synthetic data into an empty database |
| `APP_ENV=development pnpm --filter api db:reset` | Empty the database (development only) |
| `pnpm check:violations` | Prove that each check rejects a violation (needs Docker and the database) |

Single steps of `pnpm check`: `typecheck`, `lint`, `arch`, `test`, `check:ac`, `check:build`.

- When a test covers a criterion, remove its ID from `quality/ac-pending.json`.
- When a test under `apps/api` covers a criterion, remove its ID from `quality/ac-pending-api.json`.
- When adding a check, add its violation to `quality/violations/cases.js`. Narrow a test case to the files that must fail: `pnpm test <test files>`.
