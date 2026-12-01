# Evidence: Phase 10 Inventory Reads

Recorded 2026-12-01 on an Apple Silicon Mac, Node 22.23.3, pnpm 12.23.0, Colima. Backend results are against PostgreSQL. Frontend results are against the mock and are **simulated**.

## Commands

| Command | Where | Result |
|---|---|---|
| `pnpm check` | `24377b0` | 725 tests passed; backend 18 criteria covered, 13 pending |
| `pnpm test:api` | same | 159 passed |
| `pnpm check:violations` | same | 55 of 55 rejected; the working tree was unchanged |
| `pnpm test:e2e` | before the review fixes | 33 passed |
| `pnpm test:visual` | same | 4 passed |

## Done when (plan §8)

| Condition | Result |
|---|---|
| The Phase 10 criteria pass | AC-01, 02, 04, 06, 16, 17, 18, 19, 20, 32, 35 in `inventory.test.ts`; AC-13, 14 in `dataQuality.test.ts` |
| The three routes are in the isolation tests | `isolationCases.ts`; each also answers 401 without a session (AC-22) |
| `quality/ac-pending-api.json` | 13 IDs; this phase removed 13 |

## Tests and code order

The criterion and isolation tests were written before the code, but not run before it. All passed on their first run. The test of the row-ordered IDs was written with its code.

## Review

`speckit-converge` was replaced by a comparison of tasks and spec: no task was open. `code-review` at `high` ran on the branch, then on the fixes.

| Pass | Finding | Outcome |
|---|---|---|
| 1 | A date formatter was made for each vehicle | Fixed: one for each time zone |
| 1 | The facets isolation case could not fail | Fixed: names only the other store holds |
| 1 | Documents were out of date | Fixed |
| 2 | No AC-10 test proved the API answers the sync time | Fixed |
| 2 | The isolation markers could report a leak that is none | Fixed |
| 2 | Two document statements were too broad | Fixed |

The fixes of pass 2 were verified by the commands above, not by a third review.

A violation case (C-55) stopped rejecting once AC-01 left the pending list. It now adds the ID itself and removes the only test of AC-33, so it holds when the list is empty. It expects the same seven problems, with AC-33 in place of AC-34.

## Open findings

| Finding | Why it is left |
|---|---|
| Web timing tests of `actionFailures.test.tsx` and `access.test.tsx` failed in some local runs at a load average near 20, and passed at normal load | Older than this phase; changing their timing is its own decision |
| The list reads the store's whole lot (ADR-0011) | Accepted; no load time target |
| Findings left open by Phases 7 to 9 | See their evidence |

## Not verified

- Load time with several thousand vehicles.
- Windows, and Linux outside CI.

## Approved images

None changed.

## CI

Run [46665626608](https://github.com/LLHTT/inventory-dashboard/actions/runs/46665626608) passed on the final code, after one rerun: the first `checks` job failed while the runner downloaded browser packages (connection refused by the Ubuntu servers), before any test ran. These results come from CI only (Ubuntu runner).

| Job | Time | Budget |
|---|---|---|
| `checks` | 145 s | 480 s |
| `api` | 84 s | 480 s |
| `violations (1)` | 229 s | 480 s |
| `violations (2)` | 262 s | 480 s |
| `violations (3)` | 319 s | 480 s |
