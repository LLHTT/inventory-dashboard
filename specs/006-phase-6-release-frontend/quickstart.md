# Quickstart: Validate Phase 6

Follow only the root README. Sections and statements: [contracts/readme.md](contracts/readme.md).

## From a clean clone

Clone into an empty directory and use an empty package store, so nothing comes from the working copy.

| Step | Expect |
|---|---|
| 1. `pnpm install` | Succeeds with no prompt or further step |
| 2. `pnpm dev` | Prints the address in the README |
| 3. Sign in as `manager.a` | Northside Motors dashboard |
| 4. Open an aging vehicle, log an action | Dated 27 November 2026, 1:00 PM EST |
| 5. Refresh | The action is still shown |
| 6. Open the address in a separate browser profile | The action is not there |
| 7. `inventoryMock.reset()`, sign in as `manager.b` | Harbor Auto dashboard |
| 8. Log an action as `manager.b` | Dated 27 November 2026, 10:00 AM PST |
| 9. `pnpm install` under an unsupported Node | Version error |

## Commands and links

| Check | Expect |
|---|---|
| Every command in the README | Succeeds after the setup the README names |
| Every link in the README | Points to an existing file |
| `quality/ac-pending.json` | Empty |
