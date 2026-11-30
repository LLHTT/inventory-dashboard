# Contract: Components

Exported from `shared/design-system/ui/index.ts`. No component accepts `className` or `style`. None fetches, formats, computes or defaults data.

| Component | Props | Behaviour and accessibility |
|---|---|---|
| `Button` | `variant`: `primary` (default) \| `secondary`; `type`: `button` (default) \| `submit`; `disabled`; `onClick`; `children` | Native `button` |
| `Badge` | `tone`: `neutral` (default) \| `warning` \| `aging`; `children`: text, required | Meaning is in the text, never the colour alone |
| `Card` | `title?`; `children` | A section; the title is an `h2` that names it |
| `Input` | `label`; `type`: `text` (default) \| `number` \| `password`; `multiline?`; `error?`; `disabled?`; `name`, `value`, `onChange`, `required?`, `autoComplete?` | Visible label; error linked by `aria-describedby`, control marked invalid. `multiline` is for the action note and ignores `type` |
| `Select` | `label`; `options`: `{value, label}[]`; `placeholder?` (the empty choice); `error?`; `disabled?`; `name`, `value`, `onChange` | Native `select`; same labelling as Input |
| `Table` | `caption`; `columns`: `{key, header, type: 'text' \| 'number' \| 'money'}[]`; `rows`: `{id, cells}[]`; `emptyMessage` | `text` left; `number`, `money` right with tabular numerals, header included. A `null` cell shows "no value". No rows shows the empty state. Row order is kept; no sorting. Scrolls in a named, focusable region |
| `KpiTile` | `label`; `value`: `string \| null`; `note?` | `null` shows "no value". The value stays on one line; a wider one scrolls inside the tile, a named group that the keyboard can focus |
| `StateView` | `state`: `loading` \| `empty` \| `error`; `message`; `onRetry?` (error only) | `loading` is `role="status"`, `error` is `role="alert"`; retry is a Button labelled "Try again" |
| `PageLayout` | `title`; `meta?` (header content such as badges and actions); `children` | Header on `inverse` with the `h1`; `main` stacks children with the page gap and width |

**No value**: a dash that is hidden from assistive technology, plus the hidden text "No value".

**Buttons on any surface**: both variants carry their own background and a `border-strong` edge, so they look the same on light surfaces and on the dark header. `primary` is `primary` with `primary-foreground` text; `secondary` is `surface` with `foreground` text.

**Header content on a dark surface**: `meta` may hold Badges and Buttons. Badges also carry their own background. The gallery shows both there for the accessibility and visual tests.

## Placeholder screen

`PageLayout` titled "Intelligent Inventory Dashboard", with:

| Query state | Content |
|---|---|
| Pending | `StateView` loading, "Loading API status…" |
| Error | `StateView` error, "The API status could not be loaded." (no retry, as today) |
| Success | `Card` containing `role="status"` "API status: ok" |

The existing component and browser tests pass unchanged.
