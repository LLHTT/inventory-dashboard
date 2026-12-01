# Evidence: Phase 7 API Guardrails

Recorded 2026-12-01 on an Apple Silicon Mac, Node 22.23.3, pnpm 12.23.0, Colima, Docker Compose 2.28.1. Frontend results are against the mock and are **simulated**. The backend holds no business rule yet; no criterion is verified for it.

## CI job times

Seconds; the budget is under 480, the timeout 600.

| Run | Commit | `checks` | `api` | `violations (1)` | `violations (2)` | `violations (3)` |
|---|---|---|---|---|---|---|
| Before: [46610071254](https://github.com/LLHTT/inventory-dashboard/actions/runs/46610071254), last PR before the phase | `98e5121` | 157 | - | 408 | **531** | - |
| Before: [46611575024](https://github.com/LLHTT/inventory-dashboard/actions/runs/46611575024), `main` | `060e950` | 138 | - | 439 | 383 | - |
| Time changes only: [46614975851](https://github.com/LLHTT/inventory-dashboard/actions/runs/46614975851) | `7f9c317` | 149 | - | 181 | 200 | 224 |
| End of the phase: [46631049564](https://github.com/LLHTT/inventory-dashboard/actions/runs/46631049564) | `f2c6f03` | 158 | 43 | **265** | 229 | 214 |

## Commands

| Command | Where | Result |
|---|---|---|
| `pnpm check` | `ef69c5c` | 681 tests passed; 32 criteria covered, 0 pending, 4 deferred; backend 0 covered, 31 pending |
| `pnpm check`, database stopped | `ef69c5c` | Passed |
| `pnpm test:api` | `ef69c5c` | 3 passed |
| `pnpm test:api`, database stopped | `ef69c5c` | Failed: "The test database cannot be reached" |
| `pnpm check:violations` | `ef69c5c` | 54 of 54 rejected in 295 s; the working tree was unchanged |
| `pnpm test:e2e` | `59c82cc` | 33 passed |
| `pnpm test:visual` | same | 4 passed |

The browser tests were not repeated locally after the review fixes, which change no web, mock or contract file. CI ran them in the `checks` job of run 46631049564 on `f2c6f03` (from CI only).

## Quickstart

Steps 1–8 on `ef69c5c`, in the working copy.

| [Step](quickstart.md) | Result |
|---|---|
| 1–2 | Database healthy, `inventory` and `inventory_test` present; backend tests passed |
| 3 | Migration command succeeded twice |
| 4 | `200 {"status":"ok"}`, listening on `127.0.0.1` only |
| 5 | Database stopped: `503`, `INTERNAL` envelope, in 2 ms |
| 6 | Database started: `200`, same API process; it then stopped on SIGTERM |
| 7 | `test:api` failed, `check` passed |
| 8 | Empty `DATABASE_URL`: stopped, naming it |
| 9 | See Commands |
| 10 | Passed: every job under 8 minutes, `ci` requires `api` |

A server that never answers and a closed port are covered by tests, within 5 s.

## Done when (plan §8)

| Condition | Result |
|---|---|
| The slice passes in CI | Passed: run 46631049564, `api` and `checks` |
| `503` is tested | `apps/api/test/unit/health.test.ts` |
| A deliberate violation of each new check fails | C-46 to C-55, and C-01 and C-17 extended to the backend: rejected |
| Each CI job under 8 minutes | Passed: the slowest took 265 s |
| `quality/ac-pending-api.json` | 31 IDs; this phase removes none |

## Tests and code order

`scripts/tests` cases for the narrowed commands, the database command and backend coverage failed before their code. Review fixes had failing tests first, except the migration pool's error listener (no test) and the C-50 widening (proved by its violation case, not run before the fix). The backend slice is framework code, tested after. The dropped-connection test failed before its fix.

## Review

`speckit-converge` added no task. `code-review` at `high` ran on the branch, then on the fixes.

| Pass | Finding | Outcome |
|---|---|---|
| Implementation | A dropped idle connection logged the driver's whole client, with its cancel key (seen in the quickstart log) | Fixed, tested |
| 1 | A backend test file that no run includes could claim a criterion | Fixed |
| 1 | Module files outside `application` and `http` could reach `shared/db` | Fixed |
| 1 | A commented-out test counted as coverage (older than this phase) | Fixed in pass 2 |
| 1 | The health time limit applied to every query | Fixed |
| 1 | The migration command could wait for ever | Fixed: 10 s to connect |
| 1 | `run-phase` did not say the database must run | Fixed |
| 1 | Backend tests also count toward the original coverage list | **Left**, below |
| 2 | Block comments still counted; a test not starting its line was ignored | Fixed: comments are removed by the TypeScript compiler |
| 2 | Migration pool had no error listener | Fixed |
| 2 | No test of the health query's own limit | Fixed |
| 2 | Frontend test files that no run includes can claim a criterion | **Left**, below |

The fixes of pass 2 were verified by `pnpm check`, `pnpm test:api` and `pnpm check:violations`, not by a third review.

## Open findings

| Finding | Why it is left |
|---|---|
| A backend test counts toward the original coverage list too, so removing the mock test of a criterion would then go unnoticed | The original list asks whether any test covers a criterion; the Phase 8 criteria will have backend tests only. Decide when Phase 8 removes the deferred list |
| A `.spec.ts` or misplaced test file under `apps/web` or `packages` is counted although nothing runs it | Older than this phase; no such file exists |
| Two `pnpm check` runs at once can fail `scripts/tests/hooks.test.js`: both use one probe file. Seen once, when the agent's stop hook ran during a check; three reruns passed | Older than this phase |
| `scripts/violations.js` and `scripts/visual.js` handle only SIGINT and SIGTERM (from Phase 6) | Not in this phase's changes to the runner |
| `drizzle-kit` brings old `esbuild` versions and two deprecated packages | Development tool only; it serves nothing |

## Local machine changes

- `~/.docker/cli-plugins/docker-compose` now links to the Homebrew copy (approved at the gate); it pointed to a removed Docker Desktop.
- `~/.docker/config.json` still names a Docker Desktop credential helper, so a first image pull through it fails here. The database image was pulled once with a temporary empty configuration; the file was not changed.

## Not verified

- A first start of the database from a clean clone on this machine; CI covers it.
- Windows, and Linux outside CI.

## Deviations

- `CODEOWNERS` also covers `migrate.ts` and the two files that choose and require the test database.
- `.claude/skills/run-phase/SKILL.md` has a one-line correction.

## Approved images

None changed.
