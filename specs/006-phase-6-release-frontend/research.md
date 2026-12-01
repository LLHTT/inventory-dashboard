# Research: Phase 6 Release

Checked 2026-12-01 on an Apple Silicon Mac.

## R1. Two commands

- **Decision**: `pnpm install`, then `pnpm dev`, from the repository root.
- **Rationale**: Both scripts exist. An install of a clean clone with an empty package store succeeded, with no approval prompt or extra step. The start command is verified in [quickstart.md](quickstart.md).
- **Alternatives**: `pnpm build` and a preview server (three commands, no benefit for a demo); a wrapper script or container (new tooling, Principle VIII).

## R2. Getting pnpm

- **Decision**: Prerequisite `npm install -g pnpm@12.23.0`, the version in `package.json`.
- **Rationale**: Works under Node 22.23.3 and asks nothing.
- **Alternatives**: Corepack also works, but may ask before its first download, is not shipped with newer Node majors, and adds a concept the reader does not need. A reader who already has pnpm can use it.

## R3. Node version

- **Decision**: State "22.22.2 or later in the 22 line"; mention `nvm install` as one way to get the version in `.nvmrc`.
- **Rationale**: Matches `engines`. Install under Node 20 stops with `ERR_PNPM_UNSUPPORTED_ENGINE`.

## R4. Dates of logged actions

- **Decision**: "Logged actions are dated from 27 November 2026, 1:00 PM EST", with: each later one is one second after the latest; Harbor Auto shows the same moment as 10:00 AM PST; days in stock do not advance.
- **Rationale**: `SEED_NOW` is `2026-11-27T18:00:00.000Z` and `nextEventTime` in [`clock.ts`](../../packages/mock-api/src/clock.ts) adds one second after the latest stored event.

## R5. Verification

- **Decision**: Run the README by hand from a clean clone and record it in `evidence.md`.
- **Rationale**: CI already installs from a clean checkout and tests the production build. A new check would need its own violation case, for one document.
- **Alternatives**: A test comparing the README with the seed accounts (possible later if the accounts change).
