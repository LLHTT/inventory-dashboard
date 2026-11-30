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
| 10 | Pending: pull request |

## Pending

- Owner approval of the four approved images (T035).
- CI renders the same images (T004).
- CI step times and the full result under 10 minutes (T037, T051).
