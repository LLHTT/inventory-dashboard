# Quickstart: Phase 8

Prerequisites: [Phase 7 quickstart](../007-phase-7-api-guardrails/quickstart.md) steps 1–3. Commands: [contracts](contracts/commands.md).

| # | Step | Expected |
|---|---|---|
| 1 | `pnpm --filter api db:migrate` | Succeeds, also twice |
| 2 | `APP_ENV=development pnpm --filter api db:reset`, then `pnpm --filter api seed` | Counts per store; received = stored + excepted |
| 3 | `pnpm --filter api seed` again | Refuses; counts unchanged |
| 4 | `UPDATE action_event …`, `DELETE FROM activity_event` through `docker compose exec db psql` | Refused (on a table with rows) |
| 5 | `APP_ENV=production pnpm --filter api db:reset` | Refuses; data unchanged |
| 6 | Repeat step 2 | Succeeds |
| 7 | `pnpm test:api`, `pnpm check` | Pass |
