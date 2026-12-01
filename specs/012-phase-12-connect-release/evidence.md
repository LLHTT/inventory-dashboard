# Evidence: Phase 12 Connect and Release

Recorded 2026-12-01 on an Apple Silicon Mac, Node 22.23.3, pnpm 12.23.0, Colima, Docker 26.0.0, Compose 2.28.1. Results of `pnpm test:api` and `pnpm test:smoke` are against the real system. Frontend test results are against the mock and are **simulated**.

## Commands

| Command | Where | Result |
|---|---|---|
| `pnpm check` | `8969bf3` | 756 tests passed; backend 31 criteria covered, 0 pending; the production build holds no mock |
| `pnpm test:api` | before the second review fixes | 221 passed; those fixes change no backend file |
| `pnpm test:e2e` | same | 33 passed |
| `pnpm test:visual` | `8969bf3` | 4 passed |
| `pnpm test:smoke` | `8969bf3` | J1 and J2 passed; an interrupted run left no container, network or volume |
| `pnpm check:violations` | `8969bf3`, in four parts | 57 of 57 rejected; the working tree was unchanged |

## Clean clone

Commit `a9d455d` (before the review fixes), cloned into an empty directory under the home folder, started with `docker compose -p inventory-clean up --detach --wait` on the default web and database ports.

| Check | Result |
|---|---|
| Start | The three services healthy; the seed loaded |
| `GET /api/health` through the web server | 200 |
| J1 and J2 against it | Passed (the test runner and browser came from the working copy) |

The project name was set apart so that the development database was not used, and the development database was stopped to free its port. Docker reused the image layers built earlier on this machine.

## Running containers

Checked on separate stacks.

| Check | Result |
|---|---|
| Screen address reloaded | Serves the app |
| Worker file address | Answers the app's page, not a script |
| A forged `X-Forwarded-For` | The API logged the real client address |
| API restart on a loaded database | Seed refusal logged, nothing changed, healthy |
| API replaced with another address | The web server found it, without restarting |
| API process user | Not root |
| `pnpm dev` with a local API | Health and sign-in worked through the proxy (before the review fixes) |

## Done when (plan §8)

| Condition | Result |
|---|---|
| A clean clone starts with `docker compose up` | Passed, see Clean clone |
| J1 and J2 pass against it | Passed |
| The production build holds no mock | Check C-57 in `pnpm check` |

## Tests and code order

The tests of the build check, the seed option, the shard names and the commands were written before their code; the shard, seed and settings tests were run and failed first. Containers and configuration were checked after.

## Review

`speckit-converge` was replaced by a comparison of tasks and spec: no task was open. `code-review` at `high` ran on the branch, then on the fixes.

| Pass | Finding | Outcome |
|---|---|---|
| 1 | The web server lost a replaced API | Fixed, checked by hand |
| 1 | `HOST` clashes with a common shell variable | Renamed `API_HOST` |
| 1 | The mock build sat inside the production folder | Now `dist-mock` |
| 1 | Local env files could enter an image | Excluded |
| 1 | `API_PORT` in `.env` was ignored | Read |
| 1 | The smoke run ignored signals; its network was fixed | Fixed |
| 1 | The frontend plan kept a mock statement | Reworded |
| 2 | Cleanup could race an interrupted start, be cancelled, or be skipped | Fixed, interruption checked once |
| 2 | A failed removal passed; port and network settings were inconsistent | Fixed |

The fixes of pass 2 were verified by the commands above, not by a third review.

## Open findings

| Finding | Why it is left |
|---|---|
| After 2026-12-15 the seed row meant to show a future entry date is no longer in the future | Changing the shared seed data and its approved images is the owner's decision |
| The API image is about 750 MB | No size target |
| A second Ctrl+C, and the nginx re-resolution, have no automated test | Checked by hand only |
| Findings left open by Phases 7 to 11 | See their evidence |

## Not verified

- A first start with an empty image cache on this machine; CI builds from an empty one.
- Windows, and Linux outside CI.
- The app in a browser other than Chromium.

## Approved images

None changed.

## CI

Run [46685581024](https://github.com/LLHTT/inventory-dashboard/actions/runs/46685581024) passed on the final code. These results come from CI only (Ubuntu runner), among them a start of the containers from an empty image cache.

| Job | Time | Budget |
|---|---|---|
| `checks` | 172 s | 480 s |
| `api` | 87 s | 480 s |
| `smoke` | 415 s | 480 s |
| `violations (1)` | 445 s | 480 s |
| `violations (2)` | 209 s | 480 s |
| `violations (3)` | 435 s | 480 s |

Three jobs are within 65 seconds of the budget. The next addition to the violation cases or the smoke test should make room first.
