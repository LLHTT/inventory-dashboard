# Evidence: Phase 4 Sign-in and Dashboard

Recorded 2026-12-01 on an Apple Silicon Mac, Node 22.23.3, Colima. Every result is against the mock and is **simulated**.

## Local results

| [Quickstart](quickstart.md) | Result |
|---|---|
| By hand, 1–6 | Walked with a Playwright script against `pnpm dev`: sign-in, dashboard, filters across reload and back, forced error and retry, sign-out blocking two tabs, and a second tab following manager B. No console errors besides the forced 401 and 500 responses |
| `pnpm check` | 500 tests passed; 25 criteria covered, 7 pending, 4 deferred. `pnpm test` passed twice more |
| `pnpm test:e2e` | 22 passed, including J1 steps 1–4 and 8 and J3 |
| `pnpm test:visual` | 4 passed |
| `pnpm check:violations` | 39 of 39 rejected; the working tree was unchanged |
| CI | See the pull request |

## Approved images

| Image | Change |
|---|---|
| `dashboard-768.png`, `dashboard-1280.png` | New |
| `placeholder-768.png`, `placeholder-1280.png` | Removed with the placeholder screen |
| `gallery-768.png`, `gallery-1280.png` | Unchanged |

## Order of tests and code

UI is tested after it is built. The tests for the review findings were run and seen to fail before the fixes. The first image run showed the data-quality panel breaking words at 768px; it was fixed before the images were kept.

## Review

`code-review` at `high` ran twice on the branch.

| Pass | Findings | Outcome |
|---|---|---|
| 1 | Unreadable return address blanked sign-in; unreadable number silently removed a filter; malformed locale blanked the dashboard; page change lost keyboard focus; no sync facts with an invalid filter; screen isolation test missed nested routes | All fixed |
| 2 | Invalid-entry state outlived its control; filters passed to another manager; J1 tile comparison also read the table; sign-in and sign-out lost focus while pending; response contract accepted unformattable values; not-found screen had no browser tests | All fixed |
| 2 | "Try again" buttons lose the keyboard focus | **Open**, below |

The fixes of pass 2 were verified by the checks, not by a third review.

## Open finding

Pressing "Try again", or an automatic refresh of a failed region, removes the focused button and the focus returns to the page. Every control stays reachable by keyboard. A fix belongs in how `StateView` regions manage focus, which is a design-system change.

Addressed after Phase 5 by `KeepFocus`, on branch `fix-phase-5-open-findings`.

## Deviations

- `packages/contracts` changed: locales, currency codes and time zones must be readable by the formatter.
- `shared/query` was added so that the features share one refresh rule.
- C-10, C-11, C-16 and C-18 violations were retargeted, because the files and pending IDs they used are gone. C-18 will need new IDs in Phase 5.
- Number entries the browser cannot read are detected from the control, because it reports them as empty.

## Known limits

- An open, visible dashboard keeps its session alive (assumption A-09).
- Each dashboard refresh records a `dashboard_view` event, so the mock's browser storage grows faster than in Phase 3. The demo reset clears it.
