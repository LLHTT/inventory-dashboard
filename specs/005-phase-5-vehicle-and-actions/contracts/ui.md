# UI Contract: Phase 5

Adds to the [Phase 4 UI contract](../../004-phase-4-sign-in-dashboard/contracts/ui.md). HTTP routes: [`routes.ts`](../../../packages/contracts/src/routes.ts).

## Dashboard change

The "Stock number" cell is a link to `/vehicles/:id`, named by the stock number, or "No stock number".

## Vehicle screen (`/vehicles/:id`)

Header: `h1` "Vehicle {stock number}" or "Vehicle"; store name; "Sign out". Main content, in order:

| Part | Name and content |
|---|---|
| Link | "Back to dashboard", in every state |
| Table "Vehicle details" | Rows, by field: Stock number, VIN, Make, Model, Model year, Inventory type, Status, Received status, List price, In stock since, Days in stock, Aging start date, Aging, Current action. VIN mark and "Aging" badge as on the dashboard. A missing value is a dash read "No value" |
| Card "Log an action" | Select "Action" (placeholder "Choose an action"), the chosen definition, text area "Note (optional)", "n of 1,000 characters", button "Save action" ("Saving…" while saving) |
| Instead of the form | "Actions can be logged only on aging vehicles." or, when sold, "This vehicle is sold." |
| Save status | Status: "Saving…", "Action saved.". Alert: the failure text |
| Card "History" | Table "Action history": Date and time, Action (with "Previous stay" badge), Note, User. Empty: "No actions have been logged for this vehicle." Sold: "History of sold vehicles is not shown." and no table |

## Messages

| Case | Text |
|---|---|
| Loading | "Loading vehicle…" |
| Read failed | "The vehicle could not be loaded." with "Try again" |
| Not found | `h1` "Vehicle not found", "There is no vehicle at this address.", the back link |
| No action chosen | "Choose an action." |
| Note too long | "The note is longer than 1,000 characters." |
| `VEHICLE_NOT_AGING` | "Not saved. This vehicle is no longer aging." |
| `INVALID_ACTION_CODE` | "Not saved. This action can no longer be logged. Choose another." |
| Other refusal | "Not saved. Try again." |
| `CSRF` | "Not saved. Reload the page and try again." |
| Unknown outcome | "The action may or may not have been saved. Check the history before trying again." |

The limit in the texts comes from `NOTE_LIMIT` and is formatted with the configured locale.

## Checks

C-43 to C-45 and the adapted C-18: [spec Check Inventory](../spec.md#check-inventory).
