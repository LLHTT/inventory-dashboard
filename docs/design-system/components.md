# Components

The ten components of `apps/web/src/shared/design-system/ui`, imported from its `index.ts`.

For all of them (DS-07):

- Variants are the whole styling API. No component accepts `className` or `style`; position one with a surrounding layout element.
- Content arrives ready to display. Components do not fetch, format, compute or default data.

A missing value in `Table` or `KpiTile` shows a dash, read as "No value".

## Badge

A short status label.

| Prop | Values |
|---|---|
| `tone` | `neutral` (default), `warning`, `aging` |
| `children` | Text, required |

The text carries the meaning; the tone only supports it. `aging` is reserved for the "Aging" badge. Patterns: aging highlight, table, layout.

## Button

A native button for an action.

| Prop | Values |
|---|---|
| `variant` | `primary` (default), `secondary` |
| `type` | `button` (default), `submit` |
| `disabled`, `onClick`, `children` | |

Use one primary button for the main action of a view. Both variants have their own background and edge, so they work on the dark header. Patterns: filters, data states.

## Card

A section of related content, with an optional `title` that renders as an `h2` and names the section. Patterns: layout.

## Input

A labelled text control.

| Prop | Values |
|---|---|
| `label` | Required and visible |
| `type` | `text` (default), `number`, `password` |
| `multiline` | Several lines, such as an action note; ignores `type` |
| `name`, `value`, `onChange` | `onChange` receives the new text |
| `error`, `disabled`, `required`, `autoComplete` | |

States: enabled, disabled, invalid. The error is linked to the control. Patterns: filters.

## KpiTile

One figure with a `label`, a `value` (`null` means no value; `"0"` is a value) and an optional `note`. A value too wide for the tile wraps between digit groups, so all of it is always visible. Patterns: KPI tile.

## PageLayout

The page frame: a dark header with the `title` (`h1`) and optional `meta` (badges and buttons), then `main`, which stacks its children with the page gap and width. One per page. Patterns: layout.

## Select

A labelled native select.

| Prop | Values |
|---|---|
| `label` | Required and visible |
| `options` | `{ value, label }[]` |
| `placeholder` | Label of the empty choice, such as "All makes" |
| `name`, `value`, `onChange` | `onChange` receives the new value |
| `error`, `disabled` | |

States: enabled, disabled, invalid. It has no search (ADR-0008). Patterns: filters.

## StateView

The loading, empty and error views of a data region (DS-11).

| `state` | Announced as | Extra |
|---|---|---|
| `loading` | Status | |
| `empty` | Plain text | |
| `error` | Alert | `onRetry` adds a "Try again" button |

Each takes a `message` that names the region. Patterns: data states.

## Table

Rows as received; it does not sort, filter or page.

| Prop | Values |
|---|---|
| `caption` | Names the table |
| `columns` | `{ key, header, type }`; `type` is `text`, `number` or `money` |
| `rows` | `{ id, cells }`; `cells` maps column keys to content |
| `emptyMessage` | Shown instead of the table when there are no rows |

The column type sets the alignment (DS-08). A wide table scrolls inside a named region that the keyboard can reach. Patterns: table, aging highlight.

## TextLink

A link to another screen of the app, underlined.

| Prop | Values |
|---|---|
| `to` | An address inside the app |
| `state` | Optional; kept with the history entry |
| `children` | Text that names the destination, required |

Use it to go somewhere; use `Button` to do something. It is for light surfaces: its colour does not pass contrast on the header. Patterns: table, layout.

