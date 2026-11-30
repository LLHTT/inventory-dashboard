# ADR-0008: UI stack — Tailwind v4 and project components, React 19

**Status:** Accepted, 2026-11-30. Supersedes the Mantine and React choices in ADR-0001.

**Context**
- UI code must follow the project design system, and automated checks must enforce it (constitution XIV).
- Mantine's style props and inline styles accept raw values.
- The API filters, sorts and paginates, so the UI only renders rows.
- No application code exists yet.

**Decision**
- **Styling:** Tailwind v4, with the default theme removed so only project tokens exist.
- **Components:** project components on native elements in `apps/web/src/shared/design-system/ui`, with variants declared in `cva`.
- **React:** 19.
- No component or table library. TanStack Query remains.
- A library is added through a new ADR, inside `shared/design-system/ui`:

| Need | Addition |
|---|---|
| Searchable combobox, dialog, popover, dropdown menu or toast | Base UI, directly or through shadcn/ui; these are not hand-built |
| Column hiding, resizing or reordering, row selection or client-side sorting | TanStack Table |

**Alternatives**
- **Mantine:** faster to the first screen, but raw values bypass the tokens.
- **shadcn/ui on Base UI:** accessible complex widgets, which no planned component needs. It adds its own token names and conventions to govern.
- **TanStack Table:** table logic that the server already provides.

**Consequences**
- **Positive:** declared tokens and variants are the whole allowed styling API.
- **Positive:** fewer dependencies.
- **Cost:** every component and data state is built in the project.
- **Cost:** native `select` menus have limited styling and no search.
