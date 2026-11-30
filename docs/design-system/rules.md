# Design System Rules

All rules are mandatory. Checks MUST NOT be disabled to pass (constitution XIV).

**Check** names the automated check that enforces each rule, with its violation ID in [`quality/violations/cases.js`](../../quality/violations/cases.js). **Review** is the part no check covers.

Paths are under `apps/web/src/`. Components live in `shared/design-system/ui`: Button, Badge, Card, Input, Select, Table, KpiTile, StateView, PageLayout.

| ID | Rule | Check | Review |
|---|---|---|---|
| DS-01 | Raw colour, size and font values appear only in `shared/design-system/tokens.css` | Scan, `scripts/checks/raw-values.js` (C-03) | |
| DS-02 | No arbitrary Tailwind values (`w-[13px]`) or variants | ESLint (C-04) | |
| DS-03 | Only theme classes exist (`--*: initial`); durations and delays are never numbers | Theme reset and ESLint (C-24) | |
| DS-04 | No `style` prop | ESLint (C-05) | |
| DS-05 | Components use semantic tokens, never primitives | ESLint, from the names in `tokens.css`, and scan (C-06, C-25) | |
| DS-06 | Features use design-system components, not raw `button`, `input`, `select` or `table` | ESLint (C-07) | |
| DS-07 | Variants are declared with `cva`; components accept no class names or styles | Types (C-26) | That variants use `cva` |
| DS-08 | Text aligns left; numbers and money align right with tabular numerals; headers match their column | Column types and `Table` test (C-27) | Alignment outside `Table` |
| DS-09 | Parent layouts set spacing between components (`gap`) | | All of it |
| DS-10 | WCAG 2.2 AA; colour never carries meaning alone | Contrast test (C-28); axe and keyboard tests on the screen and gallery (C-20, C-29) | Colour alone, and what axe cannot detect |
| DS-11 | Every data region has loading, empty and error views | `StateView` test (C-30) | That each screen uses them; the screen's tests cover it from Phase 4 |
| DS-12 | A new token or component updates docs, gallery and tests in the same change | `scripts/checks/ds-complete.js`, gallery and contrast tests (C-31) | That the content is right |
