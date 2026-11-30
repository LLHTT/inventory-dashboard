# Contract: CI, ownership and branch protection

## Workflow `.github/workflows/ci.yml`

Triggers: every pull request, and pushes to `main`. Token permission: read contents only.

One job, `ci`, runs these steps in order:

1. Install dependencies and the test browser
2. `pnpm check`
3. `pnpm test:e2e` (builds the app)
4. `pnpm check:violations`

A failed step fails the job. On failure it uploads the browser test traces and report.

## Protection of `main`

Applied once, after the owner confirms and `ci` has passed once.

| Setting | Value |
|---|---|
| Pull request required | Yes, 0 approvals |
| Required status check | `ci`, branch up to date |
| Applies to administrators | Yes |
| Code owner review | Off |
| Force pushes, branch deletion | Blocked |

Limit: the owner can change these settings. They need a public repository on a free plan.

## `.github/CODEOWNERS`

Owner: the repository owner's account, for:

- `apps/web/src/shared/design-system/tokens.css`
- `eslint.config.js`, `.dependency-cruiser.cjs`, `tsconfig*.json`
- `vitest.config.ts`, `playwright.config.ts`, `package.json`
- `scripts/`, `quality/` (check scripts, pending list, violation cases)
- `.claude/settings.json`, `.claude/hooks/`
- `apps/web/e2e/__screenshots__/`
- `.github/`

It informs only; it blocks nothing while the author is the sole owner.

## Pull request template

Sections: summary; acceptance criteria (mocked ones labelled simulated); design-system rules; screenshots; constitution check; protected paths changed.

## Evidence for C-23

A pull request with a deliberately failing check shows the merge blocked. Record the link in the phase pull request, then close it unmerged.

## Evidence for C-19 to C-22

Show each violation failing once and record the result in the phase pull request.
