# Contract: Commands and Checks

## Commands

| Command | Behaviour | Needs Docker |
|---|---|---|
| `pnpm check` | As before; `lint` adds the DS-12 script | No |
| `pnpm test:e2e` | Journeys, accessibility, keyboard; excludes `e2e/visual` | No |
| `pnpm test:visual` | Compares with approved images in the container | Yes |
| `pnpm test:visual:update` | Rewrites approved images | Yes |
| `pnpm check:violations` | Confirms a clean baseline for each command it uses, then runs every case | Yes |

CI runs `check`, `test:e2e`, `test:visual` and `check:violations`, and on failure uploads `playwright-report/` and `test-results/` (which holds the difference images).

## Checks and violations

| ID | Enforced by | Violation case | Command |
|---|---|---|---|
| C-24 | Theme reset; `no-unknown-classes`; numeric duration rule | Default colour, size, radius, shadow, font, breakpoint and duration classes | `pnpm lint` |
| C-25 | Primitive rule built from `tokens.css`; scan for `var(--primitive-` | Add a primitive; use it as a class in a `cva` call and as a variable | `pnpm lint` |
| C-26 | Component prop types | Unknown variant, `className`, `style` | `pnpm typecheck` |
| C-27 | `Table` test | Edit the alignment of numeric columns to left | `pnpm test` |
| C-28 | `contrast.test.ts` | Point a text colour at a failing primitive; add an unpaired colour | `pnpm test` |
| C-29 | `a11y.spec.ts` on the gallery | Add an image without a text alternative to the gallery | `pnpm test:e2e` |
| C-30 | `StateView` test | Remove the error role; remove the empty view | `pnpm test` |
| C-31 | `ds-complete.js`; gallery test | A new component with no docs, gallery entry or test; a new token missing from docs; a token the gallery does not show | `pnpm lint`, `pnpm test` |
| C-32 | `visual.spec.ts` | Change the spacing base | `pnpm test:visual` |

The runner requires a case for C-01 to C-18 and C-24 to C-32. A case's command must be a step of `pnpm check`, `pnpm test:e2e` or `pnpm test:visual`.

## DS-12 script

Fails, naming the item, when:
- a `ui/*.tsx` component has no `## <Name>` section in `components.md`, is not used in `app/gallery`, or has no `test/ui/<Name>.test.tsx`;
- a token in `tokens.css` is not named in `foundations.md`.
