# Patterns

How components combine. Business rules are only referenced here; they are defined in [`../domain/business-rules.md`](../domain/business-rules.md).

## Layout

- Each screen is one `PageLayout`. Store name, "last synced at" (BR-17), the synthetic data badge (BR-20) and sign-out go in `meta`.
- Position components with wrapper elements and layout classes: `flex` or `grid` with `gap` (DS-07, DS-09). Narrow screens stack in one column; wider layouts start at `md`.
- A form is no wider than `max-w-form`.

## Table

- Declare each column's `type`; never align cells by hand.
- Format money and dates before passing them in, using the configured format (BR-37).
- Keep the order the API returns (BR-29). There are no sort controls.
- A missing value stays missing: pass `null`.
- The current action column shows the action's label as text, and `null` when there is none (AR-11).
- Pagination is a row of `Button`s below the table.

## KPI tile

- Lay tiles out in a grid: one column, two from `md`, four from `lg`.
- Pass `null` when there is no value (BR-36). Show "0" only when the value is zero.
- Use `note` for the count that qualifies a figure: aging vehicles without a price (BR-34), the data-quality count (BR-38).

## Filters

- `Select` for make and model, with an "All …" placeholder; two `number` `Input`s for the days range (BR-31).
- One secondary `Button` resets them. An invalid entry shows on its control through `error`.
- Filters change the table and the KPIs together (BR-32).

## Data states

Every data region (DS-11) shows exactly one of:

| Situation | View |
|---|---|
| Waiting for data | `StateView` `loading` |
| Request failed | `StateView` `error`, with `onRetry` when retrying can help |
| No records | `StateView` `empty`; `Table` does this itself |
| Records | The content |

Never show stale or invented data in place of a state.

## Aging highlight

An aging vehicle (BR-06) has an amber badge in its row: `<Badge tone="aging">Aging</Badge>` (BR-30). Rows are not tinted and aging vehicles have no separate section; BR-29 already lists them first. The UI never decides whether a vehicle is aging.
