# Research: Phase 2 Design System

Date: 2026-11-30. "Verified" means run on this machine; "to verify" is checked during the build.

## R1 Theme reset (DS-03)

**Decision**: `@theme { --*: initial; }` removes every default theme value; the project then declares its own.

**Verified** with Tailwind 4.3.5: `bg-red-500`, `text-white`, `rounded-lg`, `shadow-xl`, `font-serif`, `text-5xl`, `sm:`, `3xl:`, `max-w-xl`, `animate-spin`, `leading-tight` produce no CSS once reset; project values do. Utilities that take a bare number still exist: spacing multiples (`p-13`), `border-4`, `opacity-37`, `z-50`, `duration-1000`, `delay-700`.

**Follow-up**: lint rejects `duration-<number>` and `delay-<number>`, because plan §3.3 fixes motion at two durations. Spacing multiples are the 4px scale and stay. Border width, opacity and z-index are not design tokens and stay.

**To verify**: `no-unknown-classes` reports the removed classes, including inside `cva` (C-24, C-25).

**Alternative**: reset one namespace at a time. A namespace could be forgotten.

## R2 Token layers (DS-05)

**Decision**: primitives are plain variables (`--primitive-*`) in `:root`; only semantic values are in `@theme`.

**Rationale**: no primitive utility class can exist, including for new primitives. The lint rule stays so that the message names DS-05; its names are read from `tokens.css`. The raw-value scan also rejects `var(--primitive-` elsewhere.

**Alternative**: primitives in `@theme` as plan §3.4 words it. That creates classes such as `bg-slate-600` that only a hand-kept name list would block. Plan §3.4 is updated.

## R3 Contrast values

**Verified**: the ratios stated in plan §3.2 are correct (14.81, 4.83, 7.59, 3.57, 1.64, 7.42). New shades:

| Primitive | Value | On white | On `background` |
|---|---|---|---|
| blue-800 | `#0b6694` | 6.28 | 5.67 |
| red-700 | `#b42318` | 6.57 | 5.94 |
| green-800 | `#17663a` | 7.00 | 6.32 |
| amber-800 | `#8a5300` | 6.33 | 5.71 |

**Addition**: `inverse` (carbon-900) and `inverse-foreground` (white) give `accent` the dark surface plan §3.2 restricts it to. The page header uses them.

## R4 Variants and no overrides (DS-07)

**Decision**: `cva` for variants; component props are explicit types without `className` or `style`.

**Rationale**: the type check rejects both. No class merging library is needed.

## R5 One token parser

**Decision**: `parseTokens.ts`, erasable TypeScript only, imported by the gallery, tests, `eslint.config.js` and the DS-12 script.

**Verified**: Node 22.23.3 imports a `.ts` file from a script without a flag or warning, as the required `^22.22.2` allows.

Gallery colour swatches are SVG rectangles whose `fill` is the parsed value, so no style prop and no copied value is needed. Other tokens use a fixed class per token; a gallery test fails when a token has none.

## R6 Visual tests

**Decision**: `scripts/visual.js` starts `mcr.microsoft.com/playwright:v<installed version>-noble` for `linux/amd64`, mounts the installed `playwright-core` read-only and runs its browser server. The test runner stays on the host and connects with `exposeNetwork: '<loopback>'`, so the browser reaches the preview server. The port is published on 127.0.0.1 only. The script removes the container afterwards and fails with instructions if Docker is unavailable.

- Image paths carry no platform suffix, because the host differs (macOS, Linux) while the browser does not.
- `updateSnapshots: 'none'`: a missing or different image fails. Only `pnpm test:visual:update` writes.
- Captures wait for fonts, use reduced motion and cover the full page at 768px and 1280px.

**Verified** on an Apple Silicon Mac (Colima, macOS virtualisation, `linux/amd64`): images are identical across repeated runs, the mock's service worker works through the connection, the container is removed afterwards, and an unavailable Docker fails with instructions. The first run downloaded the image in about 6 minutes.

**Verified** in CI (pull request #3, `ubuntu-latest`): the images approved from the Mac match, so the fallback is not needed. The real visual tests made the comparison in place of a temporary spec and CI step.

**Alternatives**: run the whole test run in the container (needs a second, Linux `node_modules`); native screenshots per platform (two sets of images, and the owner cannot reproduce CI).

## R7 Second address

**Decision**: `App` renders the gallery when the path is `/design-system`, else the placeholder. The preview server already serves the app for deep links.

**Alternative**: add a router now. Phase 4 needs one and will choose it with the real routes.

## R8 Which command proves which violation

Source edits prove component checks (the case changes the component, then runs `pnpm test`). Browser cases run `pnpm test:e2e` or `pnpm test:visual` with a file filter. `pnpm check:violations` therefore needs the test browser and Docker. `pnpm check` and `pnpm test:e2e` do not need Docker.

## R9 Fonts

Both packages are OFL-1.1, version 5.3.0, imported by the app stylesheet and bundled by Vite. The browser test asserts that no request leaves the app's origin (FR-007).
