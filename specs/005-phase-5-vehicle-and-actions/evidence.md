# Evidence: Phase 5 Vehicle and Actions

Recorded 2026-12-01 on an Apple Silicon Mac, Node 22.23.3, Colima. Every result is against the mock and is **simulated**.

## Local results

| [Quickstart](quickstart.md) | Result |
|---|---|
| By hand, 1–6 | **Not walked by hand.** Covered by J1, J2, J4, `actions.spec.ts` and the failure tests. The vehicle screen was looked at in screenshots of the production build at 1280px and 768px, taken before the review fixes |
| `pnpm check` | 574 tests passed; 32 criteria covered, 0 pending, 4 deferred. One run failed once on an older timing test, below |
| `pnpm test` | Passed 5 more times in a row |
| `pnpm test:e2e` | 30 passed, including J1 steps 1–8, J2, J3 and J4 |
| `pnpm test:visual` | 4 passed |
| `pnpm check:violations` | 43 of 43 rejected; the working tree was unchanged |
| `pnpm check` after the CI split | 588 tests passed |
| Violation shards | `1/2` rejected 22 of 22, `2/2` rejected 21 of 21 |

## CI time

The first run (46582348891) was cancelled at the 10-minute job limit during `pnpm check:violations`, which alone needed about 10 minutes (6 min 43 s in Phase 4): four cases were added and the test suite that nine cases run grew. The limit was kept. The same cases now run in two parallel jobs, and `ci` passes only if `checks` and both parts passed. `selectShard` refuses a value that would run no case.

Run [46585393933](https://github.com/LLHTT/inventory-dashboard/actions/runs/46585393933), commit `21fbc26`, passed in 6 min 5 s. These results come from CI only (Ubuntu runner):

| Job | Result |
|---|---|
| `checks` | `pnpm check` passed with 32 criteria covered, 0 pending, 4 deferred; 30 browser tests and 4 visual tests passed |
| `violations (1)`, `violations (2)` | 22 of 22 and 21 of 21 rejected, 43 in all |
| `ci` | Passed |

That a failed job makes `ci` fail has not been seen in a run; it follows from the workflow's condition.

## Done when (plan §8)

| Condition | Result |
|---|---|
| J1 passes | Passed |
| J2 passes | Passed |
| J4 passes | Passed |
| No criterion left pending | `quality/ac-pending.json` is empty; AC-10, 11, 12 and 33 stay deferred |

## Approved images

| Image | Change |
|---|---|
| `dashboard-768.png`, `dashboard-1280.png` | Stock numbers are links |
| `gallery-768.png`, `gallery-1280.png` | `TextLink` example added |

## Order of tests and code

UI is tested after it is built. The tests for the review findings were run and seen to fail before the fixes.

## Review

`speckit-converge` added one task (return to a later page), now done. `code-review` at `high` ran on the branch, then on the fixes.

| Pass | Findings | Outcome |
|---|---|---|
| 1 | A failed session check discarded the draft; a screen opened during a save never showed how it ended; filters in history state reached the next manager; a read from before a save could be shown after it; focus lost when the form was removed; "Action saved." beside a refused submission | All fixed |
| 2 | An old save result reappeared on a later visit; a hidden screen kept requesting store data; a failed save re-enabled the form before the history was read; the focus fallback could be missing on first draw | All fixed |
| 2 | Three focus and history cases | **Open**, below |

The fixes of pass 2 were verified by the checks, not by a third review.

## Open findings

| Finding | Why it is left |
|---|---|
| After another manager signs in, Back to an **older** history entry can still apply the earlier manager's filters. Only filter text carries over; data stays limited to the signed-in store | Behaviour since Phase 4. A fix ties each history entry to the manager who made it |
| After a failed session check, the keyboard focus is on the page when the screen returns | Whole-screen version of the open Phase 4 "Try again" finding |
| If an open vehicle is read again as not found while a control has the focus, the focus returns to the page | Cannot happen with the mock short of a data reset |
| `controls.test.ts` "delays one route or all of them" failed once: an undelayed call took 60 ms against a 55 ms limit | Older test, unchanged here. Loosening it is a change to a check and needs the owner |

After the merge, branch `fix-phase-5-open-findings` addressed the first, second and fourth findings above. The third is still open. One narrower case of the first remains: after a session expires, a reload of the sign-in screen followed by another manager signing in still returns to the earlier address with its filters. Also open: if "Try again" on the sign-in screen finds a valid session, the focus returns to the page on the screen that follows.

## Deviations

- The vehicle details are a two-column table, not a list of terms, so that no new way to show a missing value was needed.
- Two actions from different places are verified with one logged outside the open screen: each store has one manager and the mock holds one session per browser.
- `RequireAuth` now hides an open screen during a failed session check instead of removing it.
- C-18 was rewritten to work with an empty pending list; C-40 and C-42 were retargeted. C-41 and the Tab test now count links too.
- A Phase 4 test that required rows without links was replaced.

## Known limits

- No idempotency key: trying again after a lost answer can create a second event (recorded in [system design](../../docs/system-design.md) §4).
- A save that never answers keeps the form disabled until the browser gives up.
