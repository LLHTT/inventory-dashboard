# Evidence: Phase 8 Database and Seed

Recorded 2026-12-01 on an Apple Silicon Mac, Node 22.23.3, pnpm 12.23.0, Colima. Backend results are against PostgreSQL. Frontend results are against the mock and are **simulated**.

## Commands

| Command | Where | Result |
|---|---|---|
| `pnpm check` | `398cc9b` | 705 tests passed; 32 criteria covered, 0 pending, 4 for the backend only; backend 4 covered, 27 pending |
| `pnpm test:api` | `398cc9b` | 54 passed |
| `pnpm test:e2e` | before the review fixes | 33 passed |
| `pnpm test:visual` | same | 4 passed |
| `pnpm check:violations` | same | 54 of 54 rejected; the working tree was unchanged |

The review fixes change no web, mock, contract or check file; CI runs the full set.

## Quickstart

[Steps](quickstart.md) 1–6 on the development database, before the review fixes.

| Step | Result |
|---|---|
| 1 | Migrations applied twice |
| 2 | north: 78 received, 76 stored, 2 excepted; harbor: 10, 10, 0 |
| 3 | Refused: not empty; counts unchanged |
| 4 | Update and delete of `action_event` refused; 6 rows remain |
| 5 | Reset refused with `APP_ENV=production` and unset |
| 6 | Reset and load succeeded; two baselines |
| 7 | See Commands |

## Done when (plan §8)

| Condition | Result |
|---|---|
| AC-10, 11, 12, 33 pass | `loadSeed.test.ts`, `reset.test.ts` |
| Direct SQL update and delete of the log tables fail | `appendOnly.test.ts`, quickstart 4 |
| Reload works after a reset | `reset.test.ts`, quickstart 6 |
| `quality/ac-pending-api.json` | 27 IDs; this phase removed 4 |

For AC-10, the stored sync time is verified. No API or screen reads it yet (assumption A-05).

## Tests and code order

Tests of the constraints and triggers failed before the migrations, and the coverage check's tests before its change. The hashing, policy and import tests failed on the missing modules. The loader and reset tests were written before the code, but not run before it. First review fixes had failing tests first, except the JSON error of the policy file (added with the fix); second review fixes had their tests written with the fix, not run before it.

## Review

`speckit-converge` was replaced by a comparison of tasks and quickstart: no task was open. `code-review` at `high` ran on the branch, then on the first fixes.

| Pass | Finding | Outcome |
|---|---|---|
| 1 | A broken seed or policy file was not named | Fixed |
| 1 | A raw row read through the data layer was decoded twice | Fixed, tested |
| 1 | The reset could empty a non-local database from a `.env` setting | The target is now printed; the `.env` setting still counts (A-04) |
| 1 | Bytes that are not UTF-8 were silently replaced | Fixed |
| 1 | A zero byte failed the load without naming the line | Named; the load still fails (A-08) |
| 1 | "Last synced at" was the start of the load | Fixed |
| 1 | A damaged hash could throw | Fixed |
| 2 | The printed reset target could differ from the real one | Fixed |
| 2 | The baseline could be dated on another day than its figures | Fixed |
| 2 | The sync time test did not prove the order | Fixed |
| 2 | A repeated message prefix; every hashing fault read as a wrong password | Fixed |

The fixes of pass 2 were verified by `pnpm check` and `pnpm test:api`, not by a third review.

## Open findings

| Finding | Why it is left |
|---|---|
| A-08 decides how a row that cannot be stored is handled, inside the spec rather than as an open question | The knowledge pack is frozen; the owner can change it |
| After 2026-12-15 the seed row meant to show a future entry date is no longer in the future (A-01) | Needs a change of the shared seed data and possibly of approved images |
| A backend test for a criterion outside the four counts only for the backend list | Intended (research R8) |
| Findings left open by Phase 7 | See its evidence; the first is closed by this phase |

## Not verified

- A first load from a clean clone on this machine; CI runs the tests on an empty database.
- Loading several thousand vehicles.
- Windows, and Linux outside CI.

## Approved images

None changed.

## CI

Run [46636462486](https://github.com/LLHTT/inventory-dashboard/actions/runs/46636462486), commit `5f10137`, passed. These results come from CI only (Ubuntu runner): every job, including the browser, visual, database and violation runs on the final code.

| Job | Time | Budget |
|---|---|---|
| `checks` | 181 s | 480 s |
| `api` | 58 s | 480 s |
| `violations (1)` | 284 s | 480 s |
| `violations (2)` | 243 s | 480 s |
| `violations (3)` | 293 s | 480 s |
