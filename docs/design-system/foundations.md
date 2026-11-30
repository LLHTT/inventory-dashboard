# Foundations

Colour, type, space, alignment and accessibility. Values live only in [`tokens.css`](../../apps/web/src/shared/design-system/tokens.css); the [gallery](#gallery) shows them.

## Layers

| Layer | Names | Use |
|---|---|---|
| Primitive | `--primitive-*` | Hold the raw values. Used only inside `tokens.css` (DS-05) |
| Theme | Everything in `@theme` | The only values usable as classes (DS-03) |

The theme removes every Tailwind default for colour, type, radius, shadow, breakpoint and motion. Multiples of the spacing base, and numeric border width, opacity and stacking order, remain. Motion uses the two named durations: `duration-<number>` and `delay-<number>` are rejected.

## Primitives

`--primitive-carbon-900`, `--primitive-carbon-800`, `--primitive-slate-900`, `--primitive-slate-800`, `--primitive-slate-600`, `--primitive-gray-500`, `--primitive-gray-300`, `--primitive-stone-200`, `--primitive-stone-100`, `--primitive-white`, `--primitive-blue-800`, `--primitive-blue-600`, `--primitive-blue-400`, `--primitive-cyan-400`, `--primitive-green-800`, `--primitive-amber-800`, `--primitive-amber-300`, `--primitive-red-700`, `--primitive-accent-gradient`

`--primitive-blue-800`, `--primitive-green-800`, `--primitive-amber-800` and `--primitive-red-700` are the darker shades behind `link`, `success`, `warning` and `danger`.

## Colour

| Token | Use |
|---|---|
| `--color-foreground` | Text |
| `--color-muted-foreground` | Secondary text, on `surface` only |
| `--color-background` | Page |
| `--color-surface` | Cards, tables, controls |
| `--color-primary`, `--color-primary-foreground` | Primary button |
| `--color-border` | Decorative dividers and card edges |
| `--color-border-strong` | Edges of controls and badges |
| `--color-ring` | Focus indicator and other non-text marks, never text |
| `--color-accent` | On `inverse` only |
| `--color-aging`, `--color-aging-foreground` | The "Aging" badge, always with its label |
| `--color-link` | Links |
| `--color-danger` | Error text and invalid controls |
| `--color-success` | Success text |
| `--color-warning` | Warning text, such as data-quality codes |
| `--color-inverse`, `--color-inverse-foreground` | The page header |
| `--background-image-brand` | Decoration only, never behind text |

### Contrast

Defined in [`contrast.ts`](../../apps/web/src/shared/design-system/contrast.ts) and verified by a test. A new colour needs a pair or a restriction there.

| Foreground | Backgrounds | Minimum |
|---|---|---|
| `foreground`, `link`, `danger`, `success`, `warning` | `surface`, `background` | 4.5 |
| `muted-foreground` | `surface` only: it fails on `background` | 4.5 |
| `primary-foreground` | `primary` | 4.5 |
| `aging-foreground` | `aging` | 4.5 |
| `inverse-foreground`, `accent` | `inverse` | 4.5 |
| `ring` | `surface`, `background`, `inverse` | 3 |
| `border-strong` | `surface`, `background`, `inverse` | 3 |
| `primary` | `surface`, `background` | 3 |

`border` is decorative and has no required ratio.

## Type

| Token | Use |
|---|---|
| `--font-heading` | `h1`, `h2` and KPI values |
| `--font-sans` | Body and interface text |
| `--font-weight-normal`, `--font-weight-medium`, `--font-weight-semibold`, `--font-weight-bold` | Weights |
| `--text-xs`, `--text-sm`, `--text-base`, `--text-lg`, `--text-xl`, `--text-2xl`, `--text-3xl`, `--text-4xl` | Sizes, each with its line height |

Table text uses `--text-sm`. Both fonts are bundled with the app.

## Space and shape

| Token | Use |
|---|---|
| `--spacing` | The base of every spacing step |
| `--radius-control`, `--radius-card`, `--radius-pill` | Controls, cards, badges |
| `--shadow-card`, `--shadow-raised` | The two elevations |
| `--breakpoint-md`, `--breakpoint-lg`, `--breakpoint-xl`, `--breakpoint-2xl` | Responsive prefixes |
| `--container-form`, `--container-page` | Widest form and page |
| `--transition-duration-fast`, `--transition-duration-slow`, `--default-transition-duration` | Motion; all zero when the user prefers reduced motion |

## Alignment

- Text aligns left. Numbers and money align right with tabular numerals. Headers match their column (DS-08).
- The parent layout sets the space between components with `gap` (DS-09). Components have no outer margin.

## Accessibility (WCAG 2.2 AA, DS-10)

- Colour never carries meaning alone: pair it with text.
- Every control has a visible label and a visible focus outline.
- Everything works by keyboard.
- Errors are linked to their control; loading and errors are announced.
- A missing value reads "No value", never zero or blank.

## Gallery

`/design-system` shows every token and every component variant. It is the target of the accessibility and visual tests.
