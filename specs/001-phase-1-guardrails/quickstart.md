# Quickstart: validating Phase 1

## Prerequisites

- Node from `.nvmrc` (`nvm use`)
- pnpm 12 (`corepack enable`, or install it)
- Test browser, once after installing: `pnpm exec playwright install chromium`

## 1. Slice (US1, SC-001)

```bash
pnpm install
pnpm dev
```

Open the printed URL. The screen shows the status `ok`.

## 2. Checks (US1, SC-002)

```bash
pnpm check
pnpm test:e2e
```

Both pass. Repeat three times with no intermittent failure. See [commands](contracts/commands.md).

## 3. Violations (US2, SC-003)

```bash
pnpm check:violations
git status --short
```

Every case reports "rejected", every ID from C-01 to C-18 appears, and `git status` shows the same as before the run. Show C-19 to C-22 failing once.

## 4. Unsupported runtime (FR-002)

With an older Node, `pnpm install` fails and names the required version.

## 5. Agent hooks (US3)

In a Claude Code session, check each row of [hooks](contracts/hooks.md):

1. Add an inline style to a screen: the DS-04 violation returns within 15 seconds.
2. Leave it and finish: the session is stopped once with the failure, then allowed to end.
3. Revert the edit.

Ask for a UI change: the `design-system` skill loads the rules.

## 6. Production build and mock (FR-009)

```bash
pnpm build && pnpm --filter web preview
```

The screen shows `ok`.

## 7. CI and protection (US4, SC-004)

Open the pull request. `ci` passes within 10 minutes. Then apply [protection](contracts/ci-and-protection.md) and record the C-23 evidence.
