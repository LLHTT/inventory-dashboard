# Evidence: Phase 6 Release

Recorded 2026-12-01 on an Apple Silicon Mac, Node 22.23.3, pnpm 12.23.0, Colima. Every result is against the mock and is **simulated**.

## Clean clone

Commit `8e98801`, cloned from the local repository into an empty directory, with an empty package store (`--store-dir`). pnpm was installed with `npm install -g pnpm@12.23.0` into a temporary prefix. Later commits change only documents.

| [Quickstart](quickstart.md) | Result |
|---|---|
| 1. `pnpm install` | Passed with no prompt or further step; the working tree stayed clean |
| 2. `pnpm dev` | Served at `http://localhost:5173/` |
| 3. `manager.a` | Northside Motors dashboard |
| 4. Two actions on `N-HOLD` | Both shown as Nov 27, 2026, 1:00 PM EST, the later one first |
| 5. Refresh | Both still shown |
| 6. Separate browser context | Neither shown |
| 7. `inventoryMock.reset()`, `manager.b` | Reset reloads the same address, so after the reset on a vehicle the dashboard address was opened before signing in. Harbor Auto dashboard |
| 8. Action on `H-001` | Nov 27, 2026, 10:00 AM PST, above the seeded event |
| 9. `pnpm install` under Node 20.19.0 | `ERR_PNPM_UNSUPPORTED_ENGINE` |

Steps 1–8 were repeated on commit `f6e2dcf`, cloned from GitHub with a new empty package store, with the same results.

Steps 3–8 were driven by a one-off Playwright script in headless Chromium, not by hand and not in a regular browser profile. The script is not committed.

## README statements

| Statement | Result |
|---|---|
| Port 5173 held by another program | The app started on 5174 |
| A second copy from the same folder | Refused, naming the first address |
| Blocked service workers | "The app could not start the mock API." |
| Plain HTTP network address | **Not tried** |
| Data and session per address; session expiry; sign-in limit | Read from the code, **not run** |
| All links | Resolve to existing files |

## Commands

| Command | Where | Result |
|---|---|---|
| `pnpm exec playwright install chromium` | Clean clone | Passed; the browser was already downloaded on this machine, so no download was tested |
| `pnpm check` | Clean clone; branch after each review fix | 604 tests passed; 32 criteria covered, 0 pending, 4 deferred |
| `pnpm test:e2e` | Clean clone; branch at `9a2a322` | 33 passed |
| `pnpm test:visual` | Working copy at `146d1b2` | 4 passed |
| `pnpm check:violations` | Working copy at `146d1b2` | 43 of 43 rejected; the working tree was unchanged |

`pnpm test:visual` and `pnpm check:violations` were not run in the clean clone: it was outside the folders Colima shares by default.

## CI

Run [46601278440](https://github.com/LLHTT/inventory-dashboard/actions/runs/46601278440), commit `f6e2dcf`, passed. These results come from CI only (Ubuntu runner):

| Job | Result |
|---|---|
| `checks` | `pnpm check` passed with 604 tests; 32 criteria covered, 0 pending, 4 deferred; 33 browser tests and 4 visual tests passed |
| `violations (1)`, `violations (2)` | 22 of 22 and 21 of 21 rejected, 43 in all |
| `ci` | Passed |

## Done when (plan §8)

| Condition | Result |
|---|---|
| A clean clone installs and runs with two commands | Passed on macOS: `pnpm install`, `pnpm dev` |
| No criterion left pending | `quality/ac-pending.json` is empty; AC-10, 11, 12 and 33 stay deferred |

## Approved images

None changed.

## Order of tests and code

No code or test changed (spec A-04).

## Review

`speckit-converge` added no task. `code-review` at `high` ran on the branch, then on the fixes.

| Pass | Findings | Outcome |
|---|---|---|
| 1 | No evidence record; data tied to the address, not said; automatic refresh keeps a session alive; browser download and ports incomplete; domain documents missing from the links | All fixed; the first by this file |
| 2 | Sleeping computer can still expire a session; a reused port keeps its own data; mock README disagreed on reset and storage | All fixed |
| 2 | Closing the terminal during a check run | **Open**, below |

The fixes of pass 2 were verified by `pnpm check`, not by a third review.

## Open findings

| Finding | Why it is left |
|---|---|
| `scripts/violations.js` and `scripts/visual.js` handle only SIGINT and SIGTERM. Closing the terminal can leave a deliberate violation in the working tree, or the browser container running | Older than this phase. It changes protected scripts, which this phase excludes (FR-012). The README says the files are restored, which holds for a finished or interrupted run |

## Not verified

- Linux for `pnpm dev`; CI covers install, build and tests there.
- Windows.

## Deviations

- The delivery plan's optional static deployment was not built (owner decision).
- The mock README was also corrected, after review.
