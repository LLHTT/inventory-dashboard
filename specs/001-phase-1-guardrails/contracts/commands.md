# Contract: commands

All run from the repository root and exit non-zero on failure.

| Command | Runs |
|---|---|
| `pnpm install` | Installs; fails on an unsupported Node version |
| `pnpm dev` | The app with the mock |
| `pnpm build` | Production build of the app, with the mock enabled |
| `pnpm test` | Unit, contract, component and integration tests |
| `pnpm check` | `typecheck`, `lint`, `arch`, `test`, `check:ac`, in that order |
| `pnpm test:e2e` | Build, preview, then browser journey and accessibility tests |
| `pnpm check:violations` | One violation case for each of C-01 to C-18 |

| `check` step | Checks |
|---|---|
| `typecheck` | C-01 |
| `lint` | C-02 to C-09, C-14, generated worker file |
| `arch` | C-10 to C-13, C-15, C-16 |
| `test` | C-17 |
| `check:ac` | C-18 |

`test:e2e` covers C-19 and C-20. It needs the test browser, installed once with `pnpm exec playwright install chromium`, and fails without it.
