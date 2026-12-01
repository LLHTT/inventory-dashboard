# Quickstart: Validate Phase 5

Prerequisites and commands: [`CLAUDE.md`](../../CLAUDE.md). Demo accounts and controls: [mock README](../../packages/mock-api/README.md).

## Automated

| Command | Expect |
|---|---|
| `pnpm check` | Passes; "0 pending, 4 deferred" |
| `pnpm test:e2e` | J1 steps 1–8, J2, J3, J4, accessibility and keyboard pass |
| `pnpm test:visual` | Four rewritten images match |
| `pnpm check:violations` | Every violation, including C-43 to C-45, is rejected |

## By hand (`pnpm dev`, `manager.a`)

1. Open the first aging vehicle from the table. See details and history.
2. Run `inventoryMock.delay(3000, 'logAction')`, choose an action and double-click "Save action". One event appears.
3. Run `inventoryMock.clear()`, go back. The row shows the action; filters are as before.
4. Open a vehicle that is not aging. No form.
5. Copy a vehicle address, sign out, sign in as `manager.b`, open it. "Vehicle not found".
6. Type a note, run `inventoryMock.fail('INTERNAL', 'logAction')`, save. The note stays and the message says to check the history.
