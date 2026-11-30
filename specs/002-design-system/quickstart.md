# Quickstart: Validate Phase 2

## Prerequisites

Node as in `.nvmrc` (`nvm use`), `pnpm install`, `pnpm exec playwright install chromium`, and Docker running for the visual tests.

## Scenarios

| # | Do | Expect | Covers |
|---|---|---|---|
| 1 | `pnpm dev`, open `/` | New header and fonts; "API status: ok" | Story 1 |
| 2 | Open `/design-system`, reload | Every token, component, variant and state | Story 2 |
| 3 | Tab through the gallery | Visible focus; every control operable; wide table scrolls by keyboard | Story 2 |
| 4 | `pnpm check` | Passes, including contrast, component and DS-12 checks | Stories 2, 4 |
| 5 | `pnpm test:e2e` | Passes without Docker | Story 2 |
| 6 | `pnpm test:visual` | Passes | Story 3 |
| 7 | Change `--spacing` in `tokens.css`, run 6, revert | Fails with expected, actual and difference images | Story 3 |
| 8 | Stop Docker, run 6 | Fails with instructions; nothing skipped | Story 3 |
| 9 | `pnpm check:violations` | Every case rejected; `git status` unchanged | Story 4 |
| 10 | Open a pull request | CI runs all four commands in under 10 minutes | SC-005 |

Repeat 4–6 three times locally and in CI with no intermittent failure (SC-004).

Details: [tokens](contracts/tokens.md), [components](contracts/components.md), [checks](contracts/checks.md).
