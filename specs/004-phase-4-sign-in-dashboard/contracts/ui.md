# UI contract: Phase 4

Tests, journeys and checks rely on these.

## Screens

| Path | Screen | Level-1 heading | Session |
|---|---|---|---|
| `/login?next=` | Sign-in | "Sign in" | No; a signed-in manager is sent on |
| `/` | Dashboard | The store's name ("Dashboard" until known) | Yes |
| any other | Not found | "Page not found" | Yes |
| `/design-system` | Gallery | "Design system" | No |

`next` is followed only if it starts with a single `/`, resolves to this origin and is not `/login`.

## Sign-in

Inputs "Sign-in name" and "Password"; button "Sign in".

| Case | Message |
|---|---|
| Empty field | "Enter your sign-in name." / "Enter your password." on the control |
| `INVALID_CREDENTIALS` | "The sign-in name or password is not correct." |
| `RATE_LIMITED` | "Too many attempts. Wait 15 minutes and try again." |
| Other | "Sign-in failed. Try again." |

## Dashboard

| Part | Accessible names and text |
|---|---|
| Header | "Last synced at …"; badge "Synthetic data"; button "Sign out" |
| Tiles | "Aging vehicles"; "Aging value" with "N aging vehicles without a price"; "Average days in stock"; "% of lot aging" with "N without a valid entry date" |
| Filters | "Make" ("All makes"), "Model" ("All models"), "Minimum days", "Maximum days", button "Reset filters" |
| Table | Caption "Inventory". Columns: Stock number, VIN, Make, Model, Status, Days in stock, List price, Aging, Current action |
| VIN marks | "Missing VIN", "Invalid VIN", "Duplicate VIN" |
| Status | "In stock", "In transit" |
| Pagination | "Previous page", "Next page", "Page X of Y · N vehicles", "First page" |
| Panel | Card "Data quality"; tables "Vehicles with data-quality problems" (Stock number, VIN, Make, Model, Problems) and "Rows not imported" (Reason, Received row) |

Each problem and reason shows a plain label followed by its code in brackets.

## Checks

| ID | Owner command | Violation | Output names |
|---|---|---|---|
| C-32 | `pnpm test:visual` | Spacing token changed | Dashboard and gallery image tests |
| C-39 | `pnpm test` | A screen added outside the public list without the guard | "C-39: /extra opens without a session" |
| C-40 | `pnpm test:e2e a11y` | An image without a name on sign-in and on the dashboard | Both screens' tests, `image-alt` |
| C-41 | `pnpm test:e2e keyboard` | Buttons removed from the Tab order | The dashboard keyboard test |
| C-42 | `pnpm test:e2e journeys` | Sign-out does nothing; the panel drops an entry | The J1 and J3 tests |
