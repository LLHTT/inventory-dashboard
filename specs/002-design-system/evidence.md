# Evidence: Phase 2 Design System

Recorded 2026-11-30 on an Apple Silicon Mac, Node 22.23.3, Colima.

## Local results

| [Quickstart](quickstart.md) | Result |
|---|---|
| 1 | `pnpm dev`: `/` shows "API status: ok" with no console errors |
| 2 | `/design-system`, reloaded: 67 token entries and 9 components |
| 3 | Covered by `keyboard.spec.ts` |
| 4–6, three runs | `pnpm check` 123 tests, `pnpm test:e2e` 8, `pnpm test:visual` 4: all passed each time. After the KPI figure fix: 124, 9 and 4 passed |
| 7 | Covered by C-32: a spacing change fails and writes difference images |
| 8 | Simulated with an unreachable `DOCKER_HOST`: the command fails with instructions. The engine was not stopped |
| 9 | `pnpm check:violations`: 28 of 28 cases rejected; the working tree and approved images unchanged. About 1 min 40 s |
| 10 | Passed: see CI results |

## CI results

Pull request #3, `ubuntu-latest`, commit `9f8c746`.

| Run | Result | Time |
|---|---|---|
| Attempt 1 | `pnpm check` 124 tests, `pnpm test:e2e` 9, `pnpm test:visual` 4, violations 28 of 28 | 3 min 29 s |
| Attempt 2 | The same, no retries | 3 min 0 s |

Step times in attempt 1: `check` 16 s, `test:e2e` 6 s, `test:visual` 33 s including the image download, `check:violations` 122 s. All well within 10 minutes.

CI renders the same images as the Apple Silicon Mac.

## Pending

- Owner approval of the four approved images (T035).
- A third CI run (T051), on the commit that records these results; see the pull request.
