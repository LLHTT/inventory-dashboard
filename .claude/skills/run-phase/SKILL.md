---
name: run-phase
description: Take one delivery phase from Spec Kit specify to a reviewed pull request, with one approval stop.
argument-hint: "Phase number, plus optional guidance (e.g. 7)"
disable-model-invocation: true
---

# Run a delivery phase

Input: `$ARGUMENTS` (a phase number, then optional guidance). If there is no number, ask for it and stop.

"The plan" is `docs/frontend-plan.md` for phases 1–6 and `docs/backend-plan.md` for phases 7–12. Phases are listed in its §8.

Running this skill asks for the commits below on the phase branch. The push and pull request are authorised by the approval at the gate. Never merge.

## Rules for the whole run

- Run each Spec Kit step through the Skill tool. Do the steps inline, in order.
- Continue from one step to the next without asking, except at the stops listed here. This overrides a step's own "wait for the user" or "next command" instructions.
- The constitution overrides this skill. Never disable, skip or weaken a check.
- Commit after each step that changes files, with the repository's `type: summary` style.
- After each step, report one line: `Step N of 8 done: <result>. Next: <step>.`

## Resume

Before step 1, find what already exists for this phase (branch, `specs/NNN-*`, checked tasks, pull request) and start at the first unfinished step. The gate counts as passed only if `git log` has the `docs: approve phase N spec and plan` commit. If `.specify/feature.json` points at another phase, do not reuse that directory.

## Steps

### 1. Preflight

1. Run `nvm use`.
2. Uncommitted changes: stop, unless they are only in this skill's directory.
3. For a new phase: check that the previous phase is merged into `main`, update `main` (fast-forward only), and create `phase-N-<short-name>`. If it is not merged, stop.
4. Commit this skill if it is uncommitted.
5. Run `pnpm install` and `pnpm check`. If the check fails before any change, stop.

### 2. Specify

Invoke `speckit-specify` with the phase's row of §8, the sections of the plan that apply (for the backend, those and the documents its "Input for each phase" table names), and the user's guidance. Name the spec directory `NNN-phase-N-<short-name>`.

Do not wait on clarifications. For each, write the recommended answer into the spec as an assumption and list it for the gate. A missing business rule is not an assumption: add it to `docs/domain/open-questions.md` and ask it at the gate.

### 3. Plan

Invoke `speckit-plan`. Where an existing design or contract document already covers something, link to it and write only what this phase adds or changes.

### 4. Tasks and analysis

1. Invoke `speckit-tasks`.
2. Invoke `speckit-analyze`.
3. Fix every CRITICAL and HIGH finding, and any cheap MEDIUM one. If this changed a file, run the analysis once more.

### 5. Gate (stop)

Show, briefly:

- scope: stories, acceptance criterion IDs, task count;
- each assumption and open question, with your recommendation;
- unresolved analysis findings;
- planned changes to paths in `.github/CODEOWNERS` and new dependencies.

Ask: "Approve to implement, push and open the pull request?" Then end the turn. After approval, apply the answers, rerun analysis if scope changed, and commit `docs: approve phase N spec and plan` (use `--allow-empty` if needed).

### 6. Implement

1. Invoke `speckit-implement`. Read `docs/design-system/rules.md` before UI tasks. Proceed past unchecked checklist items only after reporting them.
2. Invoke `speckit-converge`. If it adds tasks, implement them. Converge once only.

### 7. Verify and review

1. Run `pnpm check`, `pnpm test:e2e` and `pnpm test:visual`, and `pnpm test:api` once it exists. Also run `pnpm check:violations` if the branch changes a check, a script or a configuration file (including `quality/`, `package.json` and CI); otherwise CI runs it. `test:visual`, `test:api` and `check:violations` need Docker (`colima start`), and the last two the database (`docker compose up -d --wait db`). A command that cannot run is reported as not run.
2. Check each "Done when" condition of the phase in §8, and that its IDs are gone from `quality/ac-pending.json` or, for the backend, `quality/ac-pending-api.json`.
3. Invoke `code-review` with `high` on the branch diff against `main`.
4. Fix correctness, security and rule violations. Record any finding you leave, with the reason.
5. After fixes, run `pnpm check` and the browser tests the fixes can affect (`pnpm test:e2e`, `pnpm test:visual`), plus `pnpm check:violations` under the condition in item 1. CI runs the full set.
6. If the review led to fixes, review once more, only those fixes. Verify any further fix as in item 5.

New approved images for new screens are allowed; list them in the pull request. If an existing approved image would change and the spec does not require it, stop and show the difference.

### 8. Pull request

1. Write `evidence.md` in the spec directory, in the form of the previous phase's. Label results verified against the mock as simulated.
2. Update documents the change made inaccurate (`docs/system-design.md`, `CLAUDE.md`, READMEs).
3. Commit, push, and open the pull request using `.github/pull_request_template.md`.
4. Watch CI with `gh pr checks --watch`. Fix failures and push. Record in `evidence.md` which results come from CI only.
5. Report the link, results, anything not run, and open findings. The owner decides on the merge.

## Other stops

Stop and ask when:

- the work needs a constitution change, a new ADR or a new dependency not approved at the gate;
- it needs a check weakened;
- the same failure survives three fixes: name the doubtful assumption and ask one question.
