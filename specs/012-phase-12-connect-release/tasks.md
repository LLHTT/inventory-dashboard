# Tasks: Phase 12 Connect and Release

**Input**: [spec.md](spec.md), [plan.md](plan.md), [contracts/commands.md](contracts/commands.md)

## Phase 1: No mock in production (US2)

- [ ] T001 Write failing tests in `scripts/tests/production-build.test.js`, then `scripts/checks/production-build.js`
- [ ] T002 `apps/web/.env.mock`, mode-dependent `publicDir`, `build:mock`; browser and visual configs use it; neutral start-up message in `main.tsx`
- [ ] T003 Add `check:build` to `pnpm check`; violation case C-57

## Phase 2: Containers (US1)

- [ ] T004 Tests for `--if-empty` and `HOST`; then `apps/api/src/cli/seed.ts`, `settings.ts`, `main.ts`
- [ ] T005 Dockerfiles, start script, nginx configuration, `.dockerignore`, Compose services

## Phase 3: Smoke and development (US1, US3)

- [ ] T006 `apps/web/e2e/smoke/`, `playwright.smoke.config.ts`, `scripts/smoke.js`, `pnpm test:smoke`
- [ ] T007 Development proxy in `apps/web/vite.config.ts`
- [ ] T008 CI job `smoke`, required by `ci`; `.github/CODEOWNERS`

## Phase 4: Documents and checks

- [ ] T009 `README.md`, mock README, `CLAUDE.md`, `docs/{system-design,backend-plan,frontend-plan}.md`, `.env.example`
- [ ] T010 Clean clone, every check command
