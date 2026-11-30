# Design System Rules

All rules are mandatory. Checks MUST NOT be disabled to pass (constitution XIV).

The checks do not exist yet. Phases 1 and 2 build them; until then, review enforces every rule.

Paths are under `apps/web/src/`. Components live in `shared/design-system/ui`: Button, Badge, Card, Input, Select, Table, KpiTile, StateView, PageLayout.

| ID | Rule | Enforced by |
|---|---|---|
| DS-01 | Raw colour, size and font values appear only in `shared/design-system/tokens.css` | ESLint, grep check |
| DS-02 | No arbitrary Tailwind values (`w-[13px]`) | ESLint |
| DS-03 | Only theme classes exist (`--color-*: initial` and equivalents) | Theme reset, ESLint |
| DS-04 | No `style` prop | ESLint |
| DS-05 | Components use semantic tokens, never primitives | ESLint |
| DS-06 | Features use design-system components, not raw `button`, `input`, `select` or `table` | ESLint |
| DS-07 | Variants are declared with `cva`; callers pass layout classes only | Types, review |
| DS-08 | Text aligns left; numbers and money align right with tabular numerals; headers match their column | Column types, visual test |
| DS-09 | Parent layouts set spacing between components (`gap`) | Review |
| DS-10 | WCAG 2.2 AA; colour never carries meaning alone | Contrast test, axe |
| DS-11 | Every data region has loading, empty and error views | Component tests |
| DS-12 | A new token or component updates docs, gallery and tests in the same change | CI, review |
