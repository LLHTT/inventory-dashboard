# Quickstart: validate Phase 3

Prerequisites: `nvm use`, `pnpm install`, `pnpm exec playwright install chromium`; Docker for steps 6 and 7.

| # | Do | Expect |
|---|---|---|
| 1 | `pnpm test` | Domain, contract, configuration and existing tests pass; simulated criteria are labelled |
| 2 | `pnpm check` | Passes; coverage reports 15 covered, 17 pending, 4 deferred |
| 3 | Set `aging_threshold_days` to `"90"` (text), run `pnpm test`; restore | Fails and names the key |
| 4 | `pnpm dev`, open `/` | "API status: ok", no console errors |
| 5 | In the console: sign in as in the [mock README](../../packages/mock-api/README.md), read `/api/inventory`, log an action on an aging vehicle, reload, read the vehicle | The session and the event are still there |
| 6 | `pnpm test:e2e` and `pnpm test:visual` | Pass, including demo controls on the production build; approved images unchanged |
| 7 | `pnpm check:violations` | All cases rejected; working tree unchanged |
| 8 | `window.inventoryMock.fail('INTERNAL')`, reload; then `clear()`, reload | The error view, then "API status: ok" |
| 9 | `window.inventoryMock.reset()` | Signed out; only seeded history remains |
| 10 | Open a pull request | CI passes within 10 minutes |

Shapes and rules: [API](contracts/api.md), [mock package](contracts/mock-package.md), [checks](contracts/checks.md).
