---
name: run-phase
description: Take one delivery phase from Spec Kit specify to a reviewed pull request, with one approval stop.
argument-hint: "Phase number, plus optional guidance (e.g. 4)"
disable-model-invocation: true
---

# Run a delivery phase

Input: `$ARGUMENTS` (a phase number in `docs/frontend-plan.md` §8, then optional guidance). If there is no number, ask for it and stop.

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

Invoke `speckit-specify` with the phase's row of §8, the sections of `docs/frontend-plan.md` that apply, and the user's guidance. Name the spec directory `NNN-phase-N-<short-name>`.

Do not wait on clarifications. For each, write the recommended answer into the spec as an assumption and list it for the gate. A missing business rule is not an assumption: add it to `docs/domain/open-questions.md` and ask it at the gate.

### 3. Plan

Invoke `speckit-plan`.

### 4. Tasks and analysis

1. Invoke `speckit-tasks`.
2. Invoke `speckit-analyze`.
3. Fix every CRITICAL and HIGH finding, and any cheap MEDIUM one. Run the analysis once more.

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

1. Run `pnpm check`, `pnpm test:e2e`, `pnpm test:visual` and `pnpm check:violations`. The last two need Docker (`colima start`). A command that cannot run is reported as not run.
2. Check each "Done when" condition of the phase in §8, and that its IDs are gone from `quality/ac-pending.json`.
3. Invoke `code-review` with `high` on the branch diff against `main`.
4. Fix correctness, security and rule violations. Record any finding you leave, with the reason.
5. Repeat verification after fixes. Review at most twice.

New approved images for new screens are allowed; list them in the pull request. If an existing approved image would change and the spec does not require it, stop and show the difference.

### 8. Pull request

1. Write `evidence.md` in the spec directory, in the form of the previous phase's. Label results verified against the mock as simulated.
2. Update documents the change made inaccurate (`docs/system-design.md`, `CLAUDE.md`, READMEs).
3. Commit, push, and open the pull request using `.github/pull_request_template.md`.
4. Watch CI with `gh pr checks --watch`. Fix failures and push.
5. Report the link, results, anything not run, and open findings. The owner decides on the merge.

## Other stops

Stop and ask when:

- the work needs a constitution change, a new ADR or a new dependency not approved at the gate;
- it needs a check weakened;
- the same failure survives three fixes: name the doubtful assumption and ask one question.
