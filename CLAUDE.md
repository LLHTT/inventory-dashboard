# Intelligent Inventory Dashboard

A store manager sees aging vehicle inventory and logs actions on it (MVP).

@.specify/memory/constitution.md

## Where to look

| Need | File |
|---|---|
| Architecture, API, folder structure | `docs/system-design.md` |
| Why a decision was made | `docs/adr/` |
| Business rules, terms, entities | `docs/domain/business-rules.md`, `glossary.md`, `data-model.md` |
| Actions and metrics | `docs/domain/actions.md`, `metrics.md` |
| Acceptance criteria | `docs/domain/acceptance-tests.md` |
| Unresolved questions | `docs/domain/open-questions.md` |

## Testing

- Business rules and store isolation are test-first. UI and framework setup are tested after.
- Every test name starts with its acceptance criterion ID: `it('AC-19: …')`.
- Add every new protected route to the isolation tests.

## Commands

No application code exists yet. These are the planned commands; keep this list accurate as they are built.

| Command | Purpose |
|---|---|
| `docker compose up` | Migrate, seed if empty, start the app |
| `pnpm --filter api seed` | Load seed data |
| `APP_ENV=development pnpm --filter api db:reset` | Reset the database (development only) |
| `pnpm test` | Run all tests |
