# Evidence: Phase 1 Guardrails

All results are from the owner's machine (macOS, arm64, Node 22.23.3) unless noted.

## C-01 to C-18

`pnpm check:violations`, 2026-11-30: 18 of 18 violations rejected, and `git status` was unchanged. With the DS-04 rule removed on purpose, the run reported `FAILED C-05` and exited 1; the rule was then restored.

## C-19: browser journey test

2026-11-30. Changed the placeholder status text, ran `pnpm test:e2e`: failed in `apps/web/e2e/health.spec.ts` (expected "API status: ok", received "API checked"). Reverted; passed.

## C-20: accessibility test

2026-11-30. Added an image without alternative text to the screen, ran `pnpm test:e2e`: failed in `apps/web/e2e/a11y.spec.ts` with axe rule `image-alt`. Reverted; passed.

## C-21 and C-22: hook commands

2026-11-30. Ran the exact commands from `.claude/settings.json` with sample hook input and a Node 18 shell, with an inline style added to the placeholder screen.

| Case | Result |
|---|---|
| Edit hook | Exit 2 with `DS-04` and file and line, in 1.5 s (limit 15 s) |
| Stop hook, first time | Exit 2 with the failing output |
| Stop hook, `stop_hook_active` | Exit 0 with a `systemMessage` naming `node scripts/lint.js` |
| Stop hook, clean tree | Exit 0 |

### In a new session (T044)

2026-11-30. New Claude Code 2.1.287 session in the VS Code extension, shell Node 18.14.0. The agent added an inline style to `HealthScreen.tsx`, finished twice without fixing it, then reverted it. Times are from the session log.

| Case | Result |
|---|---|
| C-21: edit hook | Returned `DS-04` with file and line, about 1.6 s after the file changed (limit 15 s) |
| C-22: first finish | Session blocked with the failure at `node scripts/lint.js` |
| C-22: second finish | Exit 0 in 4.2 s, session allowed to end |
| Stop `systemMessage` | Visible: the owner saw it and quoted it |
| Next turn, violation still present | Blocked once again, so the limit is one block per attempt to finish, not per session |
| After the revert | `pnpm check` passed (47 tests) |

The `design-system` skill loaded when the agent invoked it. Loading it from a plain request for a UI change (quickstart §5, last line) was not tested.

## Quickstart

2026-11-30.

| Section | Result |
|---|---|
| §1 | `pnpm dev` showed "API status: ok" |
| §4 | With Node 22.13.0 (simulated through pnpm's `node-version` setting), install failed with `wanted: {"node":"^22.22.2"}`. With Node 18, pnpm itself refused and named its own minimum, 22.13 |
| §6 | The production preview showed "API status: ok" (browser test) |

## Repeated and clean-copy runs

2026-11-30.

| Run | Result |
|---|---|
| `pnpm check` and `pnpm test:e2e`, three times in a row | All passed (SC-002, local part) |
| Fresh copy of the uncommitted files in a new folder: install with the frozen lockfile, `check`, `test:e2e`, `check:violations` | All passed. This is not yet a clone of a commit (T054) |

## Not yet verified

- Whether the `design-system` skill loads from a plain request for a UI change
- CI on GitHub, its duration, and pnpm 12 with `pnpm/action-setup` (T050)
- Branch protection and C-23 (T051, T052)

