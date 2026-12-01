# Quickstart: Phase 7 API Guardrails

Prerequisites: Node of `.nvmrc`, Docker with the Compose plugin. Commands and expected behaviour: [contracts/checks.md](contracts/checks.md).

| # | Step | Expected |
|---|---|---|
| 1 | `pnpm install`, `docker compose up -d --wait db` | Both succeed; `inventory` and `inventory_test` exist |
| 2 | `pnpm test:api` | Passes |
| 3 | `cp .env.example .env`, `pnpm --filter api db:migrate` twice | Both succeed |
| 4 | `pnpm --filter api start`; `curl -i http://127.0.0.1:3000/api/health` | 200 `{"status":"ok"}` |
| 5 | `docker compose stop db`; repeat the request | 503 within 5 s, `INTERNAL` envelope, no connection detail |
| 6 | `docker compose start db`; repeat | 200, without restarting the API |
| 7 | With the database stopped: `pnpm test:api`, then `pnpm check` | The first fails; the second passes |
| 8 | Start the API with `DATABASE_URL` empty | Stops and names `DATABASE_URL` |
| 9 | `pnpm check:violations` | Every case rejected; the working tree is unchanged |
| 10 | CI | Every job under 8 minutes; `ci` requires `api` |
