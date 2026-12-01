# Frontend Delivery Plan

Status: **approved**, 2026-11-30. The changes in §1 are applied.

The delivery implements the frontend and mocks the rest of the system. `docs/system-design.md` remains the whole-system design.

## 1. Governance changes

| Change | Reason |
|---|---|
| Constitution 1.4.0: limit delivery to the frontend with a mock API | Principles VII and IX require a tested API over PostgreSQL; X, XI and XIII also bind backend code, which is deferred. For principle VII, the amendment names the untested criteria (AC-10, 11, 12, 33) and requires mocked ones to be labelled as simulated. Principle II allows resetting the mock's synthetic data. Principle XII adds the feature boundary rules (§4) |
| Constitution XIV: UI MUST follow `docs/design-system/`; checks MUST NOT be disabled to pass | Binds every spec and plan to the design system |
| ADR-0008: change the UI stack (§2) | Supersedes part of ADR-0001 |
| ADR-0009: mock API with MSW; business rules in `packages/domain` | The SQL projection in ADR-0004 is deferred with the backend; the domain placement in ADR-0007 changes. TypeScript is the only aging definition in this delivery; before the API is built, either it or the SQL projection is retired (principle X) |
| Update `system-design.md` §4 and §6–7, and the `CLAUDE.md` commands. In §6, move query keys into features; the `['inventory']` invalidation after logging an action goes through a callback (§4) | Keeps the sources of truth accurate |
| Add a delivery scope table to `system-design.md`: each part is built, mocked or designed only | The whole-system design shows what this delivery covers |

### Assumption: real-time overview

The task asks for a real-time overview, but the MVP has one seed load and no repeated sync (BR-L05). The dashboard refetches on window focus and every 60 seconds, shows "last synced at" and never labels data as live (BR-17). A refetch shows actions logged by anyone of the store; vehicle data changes only with a new load. In that delivery, on the mock, it showed only changes made in the same browser.

## 2. UI stack

| Change | Why |
|---|---|
| Mantine → Tailwind v4 | Removing the default theme limits UI code to project tokens. Mantine's style props and inline styles accept raw values |
| Mantine components → project components on native elements, with variants in `cva` | Declared variants are the whole allowed API, with fewer dependencies and conventions to govern |
| React 18 → React 19 | Moves to the current major version while no application code exists |

The cost is building every component and data state in the project. Native `select` menus have limited styling and no search.

No component or table library is used. The API filters, sorts and paginates, so the UI only renders rows. A library is added through a new ADR, inside `shared/design-system/ui`, when a need appears:

| Need | Addition |
|---|---|
| Searchable combobox, dialog, popover, dropdown menu or toast | Base UI, directly or through shadcn/ui; these are not hand-built |
| Column hiding, resizing or reordering, row selection or client-side sorting | TanStack Table |

## 3. Design system

The design system choices are inspired by [Keyloop](https://keyloop.com)'s public website. It is not Keyloop's product design system and does not use the Keyloop logo or brand assets.

### 3.1 Primitive colours

| Token | Value |
|---|---|
| carbon-900 | `#11181c` |
| carbon-800 | `#20292e` |
| slate-900 | `#1e2e3d` |
| slate-800 | `#2e4758` |
| slate-600 | `#3c576b` |
| gray-500 | `#6b7280` |
| gray-300 | `#d1d5db` |
| stone-200 | `#e6e7e8` |
| stone-100 | `#f3f3f6` |
| white | `#ffffff` |
| blue-600 | `#1290cc` |
| blue-400 | `#3da5ff` |
| cyan-400 | `#00ddff` |
| amber-300 | `#e6ac74` |
| accent gradient | `#5e78ff → #3fa9f5 → #12c6ff` |

### 3.2 Semantic colours

Components use only these.

| Token | Value | Contrast and use |
|---|---|---|
| `foreground` | carbon-800 | 14.8:1 on white |
| `muted-foreground` | gray-500 | 4.8:1 on white; not for tinted surfaces |
| `background` / `surface` | stone-100 / white | |
| `primary` / `primary-foreground` | slate-600 / white | 7.6:1 |
| `border` / `border-strong` | stone-200 / gray-500 | Strong for inputs |
| `ring` | blue-600 | 3.6:1; focus and non-text only |
| `accent` | cyan-400 | Dark surfaces only (1.6:1 on white) |
| `aging` / `aging-foreground` | amber-300 / carbon-800 | 7.4:1; always with a text label |
| `link` / `danger` / `success` / `warning` | blue-800 `#0b6694` / red-700 `#b42318` / green-800 `#17663a` / amber-800 `#8a5300` | Darker shades that pass the contrast test |
| `inverse` / `inverse-foreground` | carbon-900 / white | The page header; the surface `accent` is for |

[`tokens.css`](../apps/web/src/shared/design-system/tokens.css) is the source of values; this section records why they were chosen.

### 3.3 Type, space and shape

| Group | Value |
|---|---|
| Headings (h1, h2) | Plus Jakarta Sans |
| Body and UI | IBM Plex Sans |
| Weights | 400, 500, 600, 700 |
| Type scale (rem) | .75, .875, 1, 1.125, 1.25, 1.5, 1.875, 2.25 |
| Table body | .875rem, tabular numerals |
| Spacing | 4px base |
| Radius | 8px controls, 12px cards, pill badges |
| Breakpoints | 768, 1024, 1280, 1536 |
| Elevation | Two shadows |
| Motion | 150ms and 300ms |

Fonts are self-hosted through `@fontsource-variable` (OFL).

### 3.4 Structure

```
docs/design-system/
  README.md        scope and inspiration
  rules.md         DS rules and their checks
  foundations.md   colour, type, space, alignment, accessibility
  components.md    component usage and allowed variants
  patterns.md      layout, table, KPI tile, filters, data states, aging highlight
apps/web/src/shared/design-system/
  tokens.css       the only file with raw values (primitives in :root, semantic in @theme)
  ui/              Button, Badge, Card, Input, Select, Table, KpiTile, StateView, PageLayout, TextLink
```

Phase 2 built the first nine; Phase 5 added `TextLink`.

The `/design-system` route renders every token and variant and is the target for accessibility and visual tests.

### 3.5 Rules

The rules, DS-01 to DS-12, and the check for each are in [`design-system/rules.md`](design-system/rules.md).

Components accept no class names or styles (DS-07); a screen positions them with a wrapper element.

### 3.6 Agent compliance

| Layer | Mechanism |
|---|---|
| Guidance | Constitution XIV, `CLAUDE.md`, and a `design-system` skill that loads the rules before UI work |
| On edit | A Claude Code `PostToolUse` hook lints the changed file |
| On finish | A `Stop` hook runs `pnpm check` |
| On merge | CI is required on `main` |
| Protection | `CODEOWNERS` lists tokens, lint config, hooks, snapshots and CI; CI rejects `eslint-disable` and skipped tests |

Required code owner review is turned on only when someone other than the author can approve, because GitHub does not allow self-approval. Until then, the owner checks changes to these paths before merging.

The repository belongs to a personal GitHub account with one collaborator, which limits the protection:

- `main` takes changes only through a pull request with passing CI, for the owner too. This needs a public repository on a free plan.
- `CODEOWNERS` informs but blocks nothing.
- The owner can change or remove branch protection.
- There are no teams or organization-wide rules.

## 4. Frontend features

| Rule | Detail |
|---|---|
| Public entry | Each feature exposes an `index.ts`; `app/` imports a feature only through it |
| Query keys | Each feature owns its keys; `shared/api` holds only the client |
| Cross-feature effects | When one feature's change affects another, `app/` connects them through a callback, such as `onActionLogged` |

The MVP has one callback. The inventory list shows each vehicle's current action (AR-11), so after an action is logged, `onActionLogged` has `app/` refresh the inventory data through the `inventory` feature's public entry. KPIs, list order and vehicle data do not change (AC-28, AC-36). `vehicle` and `inventory` do not import each other.

`shared/` stays inside `apps/web`.

Micro-frontends are not planned. Reconsider if separate teams need to release features independently.

## 5. Mock system

```
packages/contracts   Zod schemas
packages/domain      pure rules: aging, KPIs, current action, row classification
packages/mock-api    MSW handlers, in-memory store, synthetic raw seed for two stores
apps/web             calls /api through shared/api only
```

- MSW runs in the browser for the app and in Node for tests. The client validates responses against the contracts.
- `mock-api` exposes only two entry points: `mock-api/browser` and `mock-api/node`.
- The only app file that imports the mock is `apps/web/src/app/startMocks.ts`, which `main.tsx` calls before rendering. It loads `mock-api/browser` with a dynamic `import()` when `VITE_API_MODE=mock`; this delivery sets it, including in the production build.
- Web test setup imports `mock-api/node`. No other file in `web` imports the mock.
- Since Phase 12, only the `mock` mode sets it: the real API is connected, and the frontend tests keep the mock ([ADR-0013](adr/0013-mock-for-frontend-tests.md), [backend plan](backend-plan.md)). Feature code does not change.
- Only the mock imports `domain`; the UI never computes aging or KPIs.
- The future API reuses the package and keeps the module ownership of ADR-0007: store date is shared, current action belongs to `actions`, and aging, KPIs and row classification belong to `inventory`. `domain` is split into matching folders, and each backend module imports only the shared folder and its own.
- The mock covers all routes and error codes, sessions, CSRF, cross-store 404, filtering, pagination and an append-only log persisted in browser storage.
- Two injected clocks: a fixed seed date for business time, so results are deterministic, and elapsed time for sessions and the sign-in limit.
- Demo controls (`window.inventoryMock`) force latency and errors, and reset browser storage. The mock provides them and they start from the same entry point, so the app UI does not depend on them. See the [mock README](../packages/mock-api/README.md).
- The mock demonstrates UI behaviour only. It provides no security or data integrity guarantee, and the README MUST say so.

## 6. Testing

Business rules and store isolation are test-first. UI and framework setup are tested after.

| Layer | Tool | Covers |
|---|---|---|
| Static | `tsc` strict, ESLint | Types, DS rules |
| Architecture | dependency-cruiser | No cross-feature imports; `app` imports features only through `index.ts`; `web` never imports `domain` directly; only `app/startMocks.ts` (`mock-api/browser`) and test setup (`mock-api/node`) import the mock; `fetch` only in `shared/api`. Checks apply to direct imports, so reaching `domain` through the mock is allowed. In `domain`, `inventory` and `actions` import only the shared folder and their own |
| Unit | Vitest | `domain`, formatters, URL–filter mapping, token contrast |
| Contract | Vitest + MSW | Schemas, isolation matrix, append-only routes, error codes |
| Component | Vitest + React Testing Library | Variants, data states, action form |
| Integration (most UI tests) | Vitest + app router + MSW | Screen flows |
| E2E | Playwright on the production build | Journeys J1–J4 |
| Accessibility | `@axe-core/playwright` | Every screen and the gallery |
| Visual | Playwright screenshots, with the browser in its Docker image (`pnpm test:visual`) | Gallery and dashboard |

### E2E journeys

**J1, happy path**

1. A store A manager signs in.
2. The dashboard shows the store, last synced time and synthetic data badge, with the oldest aging vehicle first (AC-01).
3. KPIs match the seed data (AC-19).
4. Filtering by make and days updates rows, KPIs and URL, and survives reload (AC-18).
5. An aging vehicle's page shows its history.
6. Logging "Price Reduction Planned" makes it current and keeps earlier events (AC-26).
7. Back on the dashboard, the vehicle's row shows that action (AC-36).
8. After sign-out, the dashboard is blocked (AC-22).

| Journey | Scenario | AC |
|---|---|---|
| J2 | A store A manager opens a store B vehicle URL and sees not found | AC-23 |
| J3 | The data quality panel lists every code and import exception | AC-13 |
| J4 | A non-aging vehicle offers no action form | AC-25 |

### Acceptance coverage

A script checks that every non-deferred AC ID starts a test name, unless it is on the pending list in `quality/ac-pending.json`. Each phase removes the IDs it implements, and the list MUST be empty by Phase 6. A pending or deferred ID in a test name fails the check. The script searches test files, so review catches a commented-out test.

| Group | ACs | Verification |
|---|---|---|
| UI behaviour | 01, 02, 04, 06, 08, 13, 16, 18–21, 26, 27, 29, 31, 35, 36 | Integration or E2E |
| Domain rules | 03, 05, 07, 15 | Unit |
| Simulated by the mock | 09, 14, 17, 22–25, 28, 30, 32, 34 | Contract tests, labelled as simulated |
| Deferred with the backend | 10, 11, 12, 33 | Not tested in that delivery; verified against the backend from Phase 8 |

## 7. Checks and review

- `pnpm check`: typecheck, lint, architecture, unit, contract, component and integration tests, AC coverage.
- `pnpm test:e2e`: journeys, accessibility and keyboard tests. No Docker needed.
- `pnpm test:visual`: visual tests, from Phase 2. Needs Docker. `pnpm test:visual:update` rewrites the approved images.
- GitHub Actions runs all three on every pull request and uploads traces and, from Phase 2, screenshot diffs.
- CI also runs `pnpm check:violations`, split into two parallel jobs (`VIOLATION_SHARD`) to stay within 10 minutes. The `ci` job passes only if every other job passed.
- The pull request template records ACs, DS rules, screenshots and the constitution check.
- Agent review (`/code-review`) covers rules that need judgement, followed by the owner's decision to merge.

## 8. Phases

Node 22 is required. Phases 1–6 each go through Spec Kit (specify, plan, tasks, implement) and end with CI passing.

| Phase | Delivers | Done when |
|---|---|---|
| 0. Governance | §1 changes | Approved |
| 1. Guardrails | Workspace, tooling, hooks, CI, and a thin slice: a placeholder screen calls one mocked route through `shared/api` and the contracts | The slice passes CI, and a deliberate violation of each automated check set up so far fails |
| 2. Design system | Remaining docs, tokens, components, gallery, visual test setup | Contrast, accessibility and visual tests pass |
| 3. Mock system | Contracts, domain, handlers, seed | Unit and contract tests pass |
| 4. Sign-in and dashboard | Auth, KPIs, filters, table, data quality panel | J3, J1 steps 1–4 and 8, AC-18 and AC-35 pass |
| 5. Vehicle and actions | Detail, history, action form | J1, J2 and J4 pass |
| 6. Release | README; no static deployment (owner decision, 2026-12-01) | A clean clone installs and runs with two commands |
