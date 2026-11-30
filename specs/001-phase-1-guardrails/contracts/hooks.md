# Contract: agent hooks

Configured in `.claude/settings.json`. Input is the hook JSON on stdin.

## After an edit (`PostToolUse`, `Edit|Write`)

| Case | Exit | Output |
|---|---|---|
| File outside the linted source | 0 | None |
| File passes ESLint and the DS-01 and disabled-check scans | 0 | None |
| A violation | 2 | Rule, file and line on stderr |
| Tool cannot run (runtime, dependencies, crash) | 2 | Reason on stderr |

Limit: 15 seconds (SC-005). Hook timeout: 60 seconds.

## On finish (`Stop`)

| Case | Exit | Output |
|---|---|---|
| `pnpm check` passes | 0 | None |
| Fails and `stop_hook_active` is false | 2 | End of the failing output on stderr |
| Fails and `stop_hook_active` is true | 0 | `{"systemMessage": "..."}` naming the failing step |
| Tool cannot run | As a failure | Reason |

Hook timeout: 300 seconds.

## Design-system skill

`.claude/skills/design-system/SKILL.md` triggers on UI work. It tells the agent to read `docs/design-system/rules.md` and the files it links, and holds no copy of any rule.
