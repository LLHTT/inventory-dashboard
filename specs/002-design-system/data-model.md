# Data Model: Phase 2 Design System

No business data. These are the design-system entities and their validation rules.

| Entity | Fields | Rules | Source |
|---|---|---|---|
| Primitive token | name (`--primitive-*`), raw value | Declared once, in `tokens.css`; never used outside it | `tokens.css` |
| Theme token | name (`--color-*`, `--text-*`, …), value or primitive reference | Colours reference a primitive; listed in `foundations.md`; shown in the gallery | `tokens.css` |
| Contrast pair | foreground, background, minimum (4.5 or 3), use | Both are colour tokens; ratio ≥ minimum | `contrast.ts` |
| Use restriction | colour token, reason | For a colour with no required ratio (decorative) or a limited surface | `contrast.ts` |
| Component | name, variants, states | Documented, in the gallery, tested | `shared/design-system/ui` |
| Approved image | screen, width | 2 screens × 2 widths; changed only by the update command | `e2e/__screenshots__` |

**Coverage rule**: every `--color-*` token appears in a contrast pair or a use restriction.

**Component states**

| Component | States |
|---|---|
| StateView | loading → empty, error or the screen's content; error → loading on retry. The screen owns the transition |
| Input, Select | enabled, disabled, invalid |
| KpiTile, Table cell | value, no value |
