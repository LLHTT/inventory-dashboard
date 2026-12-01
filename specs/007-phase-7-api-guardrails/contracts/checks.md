# Contracts: Phase 7

## Commands

| Command | Does | Database |
|---|---|---|
| `docker compose up -d --wait db` | Starts the database | Starts it |
| `pnpm test:api` | Backend integration tests, serially | Required; fails without it |
| `pnpm --filter api start` | Starts the API | Needed for a healthy answer |
| `pnpm --filter api db:generate` | Generates a migration | No |
| `pnpm --filter api db:migrate` | Applies migrations | Required |
| `pnpm check:violations` | As before | Also needs the database running |

## Settings

| Name | Read by | Value in `.env.example` |
|---|---|---|
| `DATABASE_URL` | API, CLI | The Compose development database |
| `APP_ENV` | API | `development` (`test`, `production`) |
| `PORT` | API | `3000` |
| `LOG_LEVEL` | API | `info` |
| `TEST_DATABASE_URL` | Backend tests, optional | The Compose test database |
| `DB_PORT` | Compose and the test default, optional | `5432` |

## `GET /api/health`

| Database | Status | Body |
|---|---|---|
| Answers within 2 s | 200 | `healthStatusSchema` |
| Down or slower | 503 | `errorEnvelopeSchema`, code `INTERNAL` |

## New checks

Each has a violation case. "api" means `apps/api/src`.

| ID | Rejects | Command |
|---|---|---|
| C-46 | A failing database test | `pnpm test:api` |
| C-47 | An import of a module other than through its `index.ts` | `pnpm arch` |
| C-48 | A module import against ADR-0007's directions; `shared` or a module importing `app`, `cli` (`shared` also: a module) | `pnpm arch` |
| C-49 | `application` importing `infrastructure` or `http`; `infrastructure` importing `http` | `pnpm arch` |
| C-50 | A database library outside `shared/db`, `modules/*/infrastructure` and `modules/seed`; module code outside `infrastructure` and `seed` importing `shared/db` | `pnpm arch` |
| C-51 | A module other than `seed` importing another owner's schema file or the schema index | `pnpm arch` |
| C-52 | `app`, `shared` or another module importing `seed` | `pnpm arch` |
| C-53 | `apps/web` importing `apps/api` | `pnpm arch` |
| C-54 | api importing domain rules outside `shared` and, in `inventory` and `actions`, its own folder; or the domain root entry | `pnpm arch` |
| C-55 | Backend coverage gaps, bad pending entries, a backend test named "(simulated)" or in a file no run includes | `pnpm check:ac` |

Extended: C-01 also rejects a backend type error; C-17 also a failing backend unit test.
