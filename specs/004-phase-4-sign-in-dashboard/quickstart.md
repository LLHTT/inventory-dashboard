# Quickstart: validating Phase 4

Prerequisites: `nvm use`, `pnpm install`, `pnpm exec playwright install chromium`; Docker for visual tests.

## By hand

1. `pnpm dev`, open the app. Expect the sign-in screen.
2. Sign in as `manager.a` ([accounts](../../packages/mock-api/README.md)). Expect "Northside Motors", the sync time, "Synthetic data", four tiles, aging vehicles first and the data-quality panel.
3. Choose a make and a minimum number of days; reload. Expect the same rows and figures.
4. Go back. Expect the previous filter.
5. In the console run `inventoryMock.fail('INTERNAL', 'inventory')`, then switch tabs and back. Expect errors in the tiles and table only. Run `inventoryMock.clear()` and "Try again".
6. Sign out, then go back. Expect the sign-in screen and no data.

## By command

| Command | Expected |
|---|---|
| `pnpm check` | Passes; 25 criteria covered, 7 pending, 4 deferred |
| `pnpm test:e2e` | J1 steps 1–4 and 8, J3, accessibility and keyboard pass |
| `pnpm test:visual` | Dashboard and gallery match at 768px and 1280px |
| `pnpm check:violations` | Every violation rejected |
