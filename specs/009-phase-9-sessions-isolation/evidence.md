# Evidence: Phase 9 Sessions and Isolation

Recorded 2026-12-01 on an Apple Silicon Mac, Node 22.23.3, pnpm 12.23.0, Colima. Backend results are against PostgreSQL. Frontend results are against the mock and are **simulated**.

## Commands

| Command | Where | Result |
|---|---|---|
| `pnpm check` | `f482fc0` | 724 tests passed; backend 5 criteria covered, 26 pending |
| `pnpm test:api` | `f482fc0` | 117 passed |
| `pnpm test:e2e` | before the review fixes | 33 passed |
| `pnpm test:visual` | same | 4 passed |
| `pnpm check:violations` | same | 55 of 55 rejected |

The review fixes change no web, mock, contract or check file; CI runs the full set.

## Quickstart

[Steps](quickstart.md) against a running API, before the review fixes.

| Step | Result |
|---|---|
| 1 | 401 envelope with `x-request-id` |
| 2–3 | Sign-in 200; me and config 200 |
| 4 | Logout 403 without the token, 204 with it; me then 401 |
| 5 | Five 401, then 429 |
| 6 | No password or token in 38 log lines |

## Done when (plan §8)

| Condition | Result |
|---|---|
| AC-22 passes | `isolation.test.ts`, for every protected route built so far |
| No password, cookie or token in logs | `logging.test.ts`, at the most verbose level, also on database failures |
| `quality/ac-pending-api.json` | 26 IDs; this phase removed AC-22 |

AC-22 covers the routes that exist. The action route joins in Phase 11.

## Tests and code order

The sign-in, isolation, logging and route-table tests were written before the code, but not run before it. The tests of both review rounds failed before their fixes, except the pass 2 tests of the sign-in limit's logging and the login removal failure, which have none.

## Review

`speckit-converge` was replaced by a comparison of tasks and quickstart: no task was open. `code-review` at `high` ran on the branch, then on the first fixes.

| Pass | Finding | Outcome |
|---|---|---|
| 1 | A failed session write could answer with the statement and its values | Fixed |
| 1 | Parallel requests could lose the token secret | Fixed: created at sign-in |
| 1 | With a secure cookie, sign-in answered 200 and stayed signed out | Fixed: it fails and says why; a trusted proxy can be named |
| 1 | Long names could use memory and evict sign-in counters | Short keys, shorter logs, smaller bodies |
| 1 | Health answered 500 with a cookie during an outage | Fixed |
| 1 | Two sign-ins at once made one fail | Fixed |
| 1 | A login was recorded for a sign-in that failed; cleanup could block sign-in | Fixed |
| 1 | A zero byte in a name answered 500; one failed decoy hash stuck | Fixed |
| 2 | The larger counter store did not reach the sign-in limiter | Fixed, tested |
| 2 | A failed save after a refusal lost the shared answer form | Fixed, tested |
| 2 | IPv6 addresses of one network were counted apart | Fixed, tested |
| 2 | A failed sign-in removed the earlier session; cleanup ran for refused sign-ins | Fixed |
| 2 | A bad proxy setting was not named; log detail was lost | Fixed |

The fixes of pass 2 were verified by `pnpm check` and `pnpm test:api`, not by a third review.

## Open findings

| Finding | Why it is left |
|---|---|
| No limit per address alone: one address can try many names | The plan fixes the limit per address and name; the accounts are published demo accounts |
| The sign-in counters are lost on a restart (A-02) | One process in the MVP |
| A request in flight during a sign-in can clear the new cookie | Behaviour of the session plugin; the manager signs in again |
| Findings left open by Phases 7 and 8 | See their evidence |

## Not verified

- A secure cookie behind a real TLS proxy.
- Behaviour under load.
- Windows, and Linux outside CI.

## Approved images

None changed.

## CI

Run [46652357646](https://github.com/LLHTT/inventory-dashboard/actions/runs/46652357646) passed on the final code. These results come from CI only (Ubuntu runner): every job, including the browser, visual, database and violation runs.

| Job | Time | Budget |
|---|---|---|
| `checks` | 152 s | 480 s |
| `api` | 66 s | 480 s |
| `violations (1)` | 269 s | 480 s |
| `violations (2)` | 243 s | 480 s |
| `violations (3)` | 279 s | 480 s |
