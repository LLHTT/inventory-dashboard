# Evidence: Phase 3 Mock System

Recorded 2026-11-30 on an Apple Silicon Mac, Node 22.23.3, Colima (Docker 29.5.2). Results verified against the mock are **simulated**.

## Local results

| [Quickstart](quickstart.md) | Result |
|---|---|
| 1, 2 | `pnpm check` three runs: 384 tests passed each time; 15 criteria covered, 17 pending, 4 deferred |
| 3 | Threshold set to the text `"90"`: `pnpm test` failed with `C-38: config/app.config.json aging_threshold_days`; restored |
| 4 | `pnpm dev`: "API status: ok", no console errors |
| 5 | The README console example, run in Chromium: signed in, logged one action; after a reload the session and event were still there |
| 6 | `pnpm test:e2e` 11 passed; `pnpm test:visual` 4 passed, approved images unchanged |
| 7 | `pnpm check:violations`: 35 of 35 rejected; the working tree was unchanged. About 2 min 20 s |
| 8 | `fail('INTERNAL')` showed the error view; `clear()` restored the status |
| 9 | `reset()` signed out; the logged action was gone |
| 10 | Not run yet: the pull request waits for the owner |

## Order of tests and code

The rule tests (US1), sign-in and read tests (US2) and detail and logging tests (US3) were run and seen to fail before their code was written. The configuration test passed at once, because the loader was part of the foundation. The demo-control tests (US4) were written with their code; they are neither business rules nor isolation tests.

## Review (spec: Check Inventory, review only)

- No file under `apps/web/src/` changed; no screen, backend or [LATER] item.
- Threshold and action codes appear in logic only through the policy. Literals are in the configuration, tests and synthetic seed history.
- Seed stores, accounts, vehicles and VINs are invented.
- `window.inventoryMock` is defined only in `startWorker`, which runs only when `VITE_API_MODE=mock`.

## Deviations

- Contract tests build their own mock instance, to pass their own storage, clock and seed.
- The sold seed vehicle has no price, so the data-quality list can show a sold vehicle.
- One time-zone value in a domain test was wrong and was corrected before commit.
- `packages/mock-api` now declares `zod`, already used by the project.

## Known limit

Each inventory read records an activity event (MR-01), and the mock keeps every one in `localStorage`. A browser that reads the list continuously for many days slows down and could fill its storage; the demo reset clears it.
