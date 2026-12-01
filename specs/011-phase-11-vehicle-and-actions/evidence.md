# Evidence: Phase 11 Vehicle and Actions

Recorded 2026-12-01 on an Apple Silicon Mac, Node 22.23.3, pnpm 12.23.0, Colima. Backend results are against PostgreSQL. Frontend results are against the mock and are **simulated**.

## Commands

| Command | Where | Result |
|---|---|---|
| `pnpm check` | `0eaf38b` | 741 tests passed; backend 31 criteria covered, 0 pending |
| `pnpm test:api` | same | 217 passed |
| `pnpm test:e2e` | same | 33 passed |
| `pnpm test:visual` | before the review fixes | 4 passed; the fixes change no screen |
| `pnpm check:violations` | same, in three parts | 55 of 55 rejected; the working tree was unchanged |

The second part stopped twice at its first run of `pnpm check`, on timing tests, while the machine's load was between 10 and 30. It passed on a quiet machine.

## Done when (plan §8)

| Condition | Result |
|---|---|
| The Phase 11 criteria pass | AC-08, 24 to 29, 31, 34, 36 in `vehicle.test.ts`; AC-09, 23, 30 there and in `isolation.test.ts` |
| `quality/ac-pending-api.json` is empty | Yes |
| Idempotency in API, mock and form | `idempotency.test.ts`, `actions.test.ts` (mock), `submissionKey.test.tsx` |
| Complete isolation matrix | Every protected route is in `isolationCases.ts` |

For AC-36, the API shows the new current action with unchanged order and figures. The refresh without a reload stays a frontend test (simulated).

## Tests and code order

The backend criterion, isolation and idempotency tests were written before the code, but not run before it. The mock and form tests of the key were written with their code. The tests of the first review failed before their fixes; those of the second review were written with theirs.

## Review

`speckit-converge` was replaced by a comparison of tasks and spec: no task was open. `code-review` at `high` ran on the branch, then on the fixes.

| Pass | Finding | Outcome |
|---|---|---|
| 1 | A key kept for the whole session could report an old event as a new save | Fixed: the key lives as long as the draft |
| 1 | A note with half a two-part character was altered | Refused by the contract |
| 1 | A used key on another store's vehicle answered 409, unlogged | Fixed: 404 and logged |
| 1 | The mock accepted a note the API refused | Fixed in the contract |
| 1 | An unreadable address logged no answer | Fixed |
| 2 | A violation case no longer changed anything (C-43) | Updated to the new guard line; it still fails the same test |
| 2 | The mock read the vehicle ID by letter case | Fixed, tested |
| 2 | Test names without their criterion; a stale comment | Fixed |
| 2 | A retry after leaving the vehicle sends a new key | **Left**, below |
| 2 | A refused invalid character gets no field message | **Left**, below |

## Open findings

| Finding | Why it is left |
|---|---|
| A save whose answer is lost, repeated after leaving the vehicle, can create a second event | The draft is gone too, so it counts as a new submission; the screen asks the manager to check the history first. The first review asked for exactly this limit |
| Staying on the vehicle, an unchanged draft repeats the key even after another user's event | The plan keeps the key while the same content is retried |
| A note with a character that cannot be stored is refused with the general message | A new screen message is a design change; such text is rare |
| Web timing tests fail under high machine load, among them C-43 "stays disabled after leaving and returning" | Older than this phase |
| Findings left open by Phases 7 to 10 | See their evidence |

## Not verified

- The web app against this API (Phase 12).
- Windows, and Linux outside CI.

## Approved images

None changed.

## CI

Run [46675472534](https://github.com/LLHTT/inventory-dashboard/actions/runs/46675472534) passed on the final code, after one rerun: the first `checks` job failed while the runner installed browser packages, before any test ran (the same happened in Phase 10). These results come from CI only (Ubuntu runner).

| Job | Time | Budget |
|---|---|---|
| `checks` | 146 s | 480 s |
| `api` | 92 s | 480 s |
| `violations (1)` | 270 s | 480 s |
| `violations (2)` | 294 s | 480 s |
| `violations (3)` | 369 s | 480 s |
