# Patterns

How components combine. Business rules are only referenced here; they are defined in [`../domain/business-rules.md`](../domain/business-rules.md).

## Layout

- Each screen is one `PageLayout`. Store name, "last synced at" (BR-17), the synthetic data badge (BR-20) and sign-out go in `meta`.
- Position components with wrapper elements and layout classes: `flex` or `grid` with `gap` (DS-07, DS-09). Narrow screens stack in one column; wider layouts start at `md`.
- A form is no wider than `max-w-form`.
- The dashboard stacks filters, KPI tiles, the inventory table and the data-quality panel at full width.
- `Card` breaks long words. Around a `Table` inside a card, use a `wrap-normal` wrapper, so the table scrolls instead.

## Table

- Declare each column's `type`; never align cells by hand.
- Format money and dates before passing them in, using the configured format (BR-37).
- Keep the order the API returns (BR-29). There are no sort controls.
- A missing value stays missing: pass `null`.
- The current action column shows the action's label as text, and `null` when there is none (AR-11).
- A row that leads to another screen links from its first cell with `TextLink`, with text even when the value is missing ("No stock number").
- Pagination is a row of `Button`s below the table: previous, the page, page count and total, and next. Past the last page, offer the first page.
- A cell that is empty on purpose, such as the aging column of a vehicle that is not aging, passes `''`. A VIN problem is a `warning` badge beside the VIN ("Missing VIN", "Invalid VIN", "Duplicate VIN").

## KPI tile

- Lay tiles out in a grid: one column, two from `md`, four from `lg`.
- Pass `null` when there is no value (BR-36). Show "0" only when the value is zero.
- Use `note` for the count that qualifies a figure: aging vehicles without a price (BR-34), the data-quality count (BR-38).

## Record

- One record is a two-column `Table` of field and value, so a missing value shows as in any table.
- A `TextLink` back to the list comes first and is there in every state.

## Forms that write

- While a request is in progress the controls and submit button are disabled, and only one request can be started.
- A status area that is always present takes the focus on submission and announces progress and success; failure shows `StateView` `error`.
- The entry is kept after a failure and a refresh, and cleared after success. Nothing is retried automatically.

## Filters

- `Select` for make and model, with an "All …" placeholder; two `number` `Input`s for the days range (BR-31).
- One secondary `Button` resets them. An invalid entry shows on its control through `error`.
- Filters change the table and the KPIs together (BR-32). They apply without a submit button; a typed number applies after a short pause, on Enter or when the control is left.
- While an entry is invalid, the table and tiles ask for it to be corrected. They show no other results.

## Data states

Every data region (DS-11) shows exactly one of:

| Situation | View |
|---|---|
| Waiting for data | `StateView` `loading` |
| Request failed | `StateView` `error`, with `onRetry` when retrying can help |
| No records | `StateView` `empty`; `Table` does this itself |
| Records | The content |

The component that switches between these views wraps them in `KeepFocus` (`shared/focus`), so that "Try again" and automatic refreshes do not drop the keyboard focus.

Never show stale or invented data in place of a state. A failed refresh replaces the data with the error; a successful one replaces it without showing loading.

## Aging highlight

An aging vehicle (BR-06) has an amber badge in its row: `<Badge tone="aging">Aging</Badge>` (BR-30). Rows are not tinted and aging vehicles have no separate section; BR-29 already lists them first. The UI never decides whether a vehicle is aging.
