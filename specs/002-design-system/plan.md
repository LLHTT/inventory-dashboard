# Implementation Plan: Phase 2 Design System

**Branch**: `phase-2-design-system` | **Date**: 2026-11-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/002-design-system/spec.md`

## Summary

Replace the default Tailwind theme with project tokens in one file, build the nine components with `cva` variants and no `className` or `style` props, show them all at `/design-system`, and rebuild the placeholder screen with them. Add checks C-24 to C-32, each with a repeatable violation. Visual tests run the test runner on the host and the browser in the pinned Playwright container ([R6](research.md)).

## Technical Context

**Language/Version**: TypeScript 6.0 on Node `^22.22.2`

**Primary Dependencies**: React 19, Tailwind 4.3; new: `class-variance-authority` 0.7.1, `@fontsource-variable/ibm-plex-sans` and `@fontsource-variable/plus-jakarta-sans` 5.3.0

**Storage**: N/A

**Testing**: Vitest 5, React Testing Library, Playwright 1.65.1 with axe, ESLint 10 with `better-tailwindcss`

**Target Platform**: Modern browsers; static production build

**Project Type**: pnpm monorepo, web app with a mock API

**Performance Goals**: CI result within 10 minutes (SC-005)

**Constraints**: Free tools only. Docker is needed only for `pnpm test:visual`. Light mode only. No component or table library

**Scale/Scope**: 9 components, 2 addresses (`/`, `/design-system`), 9 new checks, 4 approved images

## Constitution Check

*Checked before research and again after design: **pass**, no violations.*

| Principle | Result | How |
|---|---|---|
| Delivery Scope, IX | Pass | Frontend only; no contract, domain or mock change |
| I, II, IV | Not touched | No vehicle data or action log |
| III | Pass | Missing values render as "no value"; no component defaults one |
| V, XI | Pass | The gallery is public, holds synthetic examples only and calls no route |
| VI | Pass | No threshold or action list in components; gallery examples are labelled example text |
| VII | Pass | No business rule is built; the pending list is unchanged |
| VIII | Pass | Phase 2 items only. No router: one path check until Phase 4 ([R7](research.md)) |
| X, XIII | Not touched | No domain or backend code |
| XII | Pass | Components live in `shared/`; the gallery lives in `app/`; features import only `shared/` |
| XIV | Pass | Completes the system and its checks; DS-05 and DS-07 become stricter |

## Project Structure

### Documentation (this feature)

```text
specs/002-design-system/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── contracts/        tokens.md, components.md, checks.md
├── checklists/       requirements.md
└── tasks.md          created by /speckit-tasks
```

### Source Code (repository root)

Only new (+) and changed (~) paths.

```text
docs/design-system/       + foundations.md, components.md, patterns.md; ~ README.md, rules.md
apps/web/src/
  app/                    ~ App.tsx (path check), styles.css, main.tsx (only if its error text needs it)
  app/gallery/            + Gallery.tsx and sections
  features/health/        ~ HealthScreen.tsx
  shared/design-system/   + tokens.css, parseTokens.ts, contrast.ts
  shared/design-system/ui/          + nine components, index.ts
  shared/design-system/ui/internal/ + NoValue.tsx
apps/web/test/            + ui/<Name>.test.tsx, gallery.test.tsx, contrast.test.ts
apps/web/e2e/             ~ a11y.spec.ts; + keyboard.spec.ts
apps/web/e2e/visual/      + visual.spec.ts
apps/web/e2e/__screenshots__/     + approved images
playwright.visual.config.ts       +
playwright.config.ts              ~ ignores the visual folder
scripts/visual.js                 + starts the container, runs Playwright, stops it
scripts/checks/ds-complete.js     + DS-12; scripts/tests/ds-complete.test.js
scripts/checks/raw-values.js      ~ also rejects primitive variables outside tokens.css
scripts/lint.js, scripts/violations.js  ~
eslint.config.js                  ~ DS-05 from tokens; numeric duration and delay
quality/violations/cases.js       ~ C-24 to C-32
package.json, apps/web/package.json, tsconfig.json, vitest.config.ts  ~
.github/workflows/ci.yml, .github/CODEOWNERS, .github/pull_request_template.md  ~
.claude/skills/design-system/SKILL.md  ~
```

**Structure Decision**: plan §3.4, plus `parseTokens.ts` (one parser for the gallery, tests, lint and DS-12 check) and `contrast.ts` (the documented colour pairs).

## Build order

1. **Visual spike** (needs Docker running): one screenshot through the container, on this machine and in CI, compared. It settles the largest risk before images are approved.
2. Tokens, theme reset, fonts, lint changes; C-24, C-25.
3. Contrast pairs and test; C-28.
4. Components, each with its test and docs entry; C-26, C-27, C-30.
5. Gallery, placeholder rebuild, DS-12 check; C-31.
6. Accessibility and keyboard tests; C-29.
7. Visual tests, approved images; C-32.
8. CI, ownership file, rules and other documentation; pull request.

The tasks group by user story: C-28, C-29 and C-32 are added with their checks; the other cases are added together in the last story.

## Documentation updates

| File | Change |
|---|---|
| `docs/design-system/README.md` | Link all documents; values come from `tokens.css` |
| `docs/design-system/rules.md` | Enforcement per rule; reword DS-07 |
| `docs/frontend-plan.md` | §3.2 add `inverse` tokens and the chosen shades; §3.4 primitives sit outside `@theme`; §3.5 DS-07; §6–7 `pnpm test:visual` |
| `docs/system-design.md` | §7 commands |
| `CLAUDE.md` | `test:visual`, `test:visual:update`, Docker; what `check:violations` needs |
| `design-system` skill, PR template | Run `pnpm test:visual` after UI changes |

## Risks

| Risk | Mitigation |
|---|---|
| Images differ between an Apple Silicon Mac (emulated `linux/amd64`) and CI, or Chromium fails under emulation | Spike first. Fallback: a CI step runs `pnpm test:visual:update` and uploads the images; the owner approves the downloaded images, which are then committed |
| `tokens.css?raw` is empty in Vitest or unresolved by the architecture check | Verify in step 2; adjust the tool's configuration, not the check |
| CI exceeds 10 minutes | Measure when the visual step is added to CI; run browser violations with a test filter, or move them to a separate job |

## Complexity Tracking

No violations.
