# Intelligent Inventory Dashboard

A store manager sees aging vehicle inventory and logs actions on it (MVP).

This delivery builds the frontend. A mock API stands in for the backend.

@.specify/memory/constitution.md

## Where to look

| Need | File |
|---|---|
| Architecture, API, folder structure | `docs/system-design.md` |
| Delivery scope, phases, test layers | `docs/frontend-plan.md` |
| Design system | `docs/design-system/` |
| Why a decision was made | `docs/adr/` |
| Business rules, terms, entities | `docs/domain/business-rules.md`, `glossary.md`, `data-model.md` |
| Actions and metrics | `docs/domain/actions.md`, `metrics.md` |
| Acceptance criteria | `docs/domain/acceptance-tests.md` |
| Unresolved questions | `docs/domain/open-questions.md` |

## UI

- Before UI work, read `docs/design-system/rules.md`.
- Never disable or skip a check to make it pass.

## Testing

- Business rules and store isolation are test-first. UI and framework setup are tested after.
- Every test that covers a criterion starts with its ID: `it('AC-19: …')`.
- Add every new protected route to the isolation tests.
- Label criteria verified against the mock as simulated. AC-10, 11, 12 and 33 are deferred.

## Commands

No application code exists yet. These are the planned commands; keep this list accurate as they are built. Node 22 is required.

| Command | Purpose |
|---|---|
| `pnpm install` | Install dependencies |
| `pnpm dev` | Start the app with the mock API |
| `pnpm build` | Build the production app |
| `pnpm test` | Run unit, contract, component and integration tests |
| `pnpm check` | Typecheck, lint, architecture checks, tests, AC coverage |
| `pnpm test:e2e` | Journeys, accessibility and visual tests |
