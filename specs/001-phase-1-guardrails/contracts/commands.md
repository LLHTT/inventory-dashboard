# Contract: commands

All run from the repository root and exit non-zero on failure.

| Command | Runs |
|---|---|
| `pnpm install` | Installs; fails on an unsupported Node version |
| `pnpm dev` | The app with the mock |
| `pnpm build` | Production build of the app, with the mock enabled |
| `pnpm test` | Unit, contract, component and integration tests |
| `pnpm check` | `typecheck`, `lint`, `arch`, `test`, `check:ac`, in that order |
| `pnpm test:e2e` | Build, preview, browser container, then journey, accessibility and visual tests |
| `pnpm test:e2e:update` | Same environment; rewrites visual snapshots |
| `pnpm check:violations` | Every violation case |

| `check` step | Checks |
|---|---|
| `typecheck` | C-01 |
| `lint` | C-02 to C-09, C-14, generated worker file |
| `arch` | C-10 to C-13, C-15, C-16 |
| `test` | C-17 |
| `check:ac` | C-18 |

`test:e2e` covers C-19 to C-21. It fails, and skips nothing, when Docker is unavailable.

`pnpm check` needs no Docker.
