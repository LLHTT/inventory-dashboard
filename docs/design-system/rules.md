# Design System Rules

All rules are mandatory. Checks MUST NOT be disabled to pass (constitution XIV).

**Now** says what enforces each rule today. Where no check exists yet, review enforces the rule. Phase 2 adds the remaining checks. Every automated check has a deliberate violation in `quality/violations/cases.js` or in the browser tests.

Paths are under `apps/web/src/`. Components live in `shared/design-system/ui`: Button, Badge, Card, Input, Select, Table, KpiTile, StateView, PageLayout.

| ID | Rule | Enforced by | Now |
|---|---|---|---|
| DS-01 | Raw colour, size and font values appear only in `shared/design-system/tokens.css` | Scan (`scripts/checks/raw-values.js`) | Check |
| DS-02 | No arbitrary Tailwind values (`w-[13px]`) or variants | ESLint | Check |
| DS-03 | Only theme classes exist (`--color-*: initial` and equivalents) | Theme reset, ESLint | Phase 2. Until then ESLint rejects unknown classes, but default Tailwind classes exist |
| DS-04 | No `style` prop | ESLint | Check |
| DS-05 | Components use semantic tokens, never primitives | ESLint | Check, for the primitive names |
| DS-06 | Features use design-system components, not raw `button`, `input`, `select` or `table` | ESLint | Check |
| DS-07 | Variants are declared with `cva`; callers pass layout classes only | Types, review | Review |
| DS-08 | Text aligns left; numbers and money align right with tabular numerals; headers match their column | Column types, visual test | Review |
| DS-09 | Parent layouts set spacing between components (`gap`) | Review | Review |
| DS-10 | WCAG 2.2 AA; colour never carries meaning alone | Contrast test, axe | axe on the placeholder screen; contrast test in Phase 2 |
| DS-11 | Every data region has loading, empty and error views | Component tests | Review |
| DS-12 | A new token or component updates docs, gallery and tests in the same change | CI, review | Review |
