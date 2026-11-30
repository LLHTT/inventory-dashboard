# Contract: Tokens

`apps/web/src/shared/design-system/tokens.css` is the only source of values.

## Layout of the file

1. `:root` — primitives, `--primitive-<name>`: plan §3.1 plus the shades of [research R3](../research.md).
2. `@theme { --*: initial; … }` — everything usable as a class.
3. Base rules that need values: body and heading fonts, focus ring, reduced motion.

`app/styles.css` imports Tailwind, the two font packages and then this file.

## Theme tokens

| Group | Tokens | Values |
|---|---|---|
| Colour | `foreground`, `muted-foreground`, `background`, `surface`, `primary`, `primary-foreground`, `border`, `border-strong`, `ring`, `accent`, `aging`, `aging-foreground`, `link`, `danger`, `success`, `warning`, `inverse`, `inverse-foreground` | Plan §3.2, R3 |
| Gradient | `--background-image-brand` | Plan §3.1; decoration only, never behind text |
| Font | `sans`, `heading` | IBM Plex Sans, Plus Jakarta Sans, each with a system fallback |
| Weight | `normal`, `medium`, `semibold`, `bold` | 400–700 |
| Text size | `xs`, `sm`, `base`, `lg`, `xl`, `2xl`, `3xl`, `4xl`, each with a line height | Plan §3.3 sizes |
| Spacing | `--spacing` | 0.25rem |
| Radius | `control`, `card`, `pill` | 8px, 12px, full |
| Breakpoint | `md`, `lg`, `xl`, `2xl` | 48, 64, 80, 96rem |
| Shadow | `card`, `raised` | Two elevations |
| Motion | `fast`, `slow` (`--transition-duration-*`), default transition | 150ms, 300ms; 0ms with reduced motion |
| Width | `--container-form`, `--container-page` | Content widths for forms and pages |

## Contrast pairs

| Foreground | Backgrounds | Minimum |
|---|---|---|
| `foreground`, `link`, `danger`, `success`, `warning` | `surface`, `background` | 4.5 |
| `muted-foreground` | `surface` only | 4.5 |
| `primary-foreground` | `primary` | 4.5 |
| `aging-foreground` | `aging` | 4.5 |
| `inverse-foreground`, `accent` | `inverse` | 4.5 |
| `ring` | `surface`, `background`, `inverse` | 3 |
| `border-strong` | `surface`, `background`, `inverse` | 3 |
| `primary` (control against page) | `surface`, `background` | 3 |

Restriction: `border` is decorative.
