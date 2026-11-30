# Spec review: ticket 08 (Rollback with "The tag below")

Scope: commit bde8bd3, against the ticket's acceptance criteria. Rulings checked: none apply to ticket 08.

## Findings

### S1: partial, new, severity -

Criterion (Rules 13 to 16, "A Rollback"): "given "The tag below", `prod-2026-12-01-1`; then Production runs that tag's commit. `/version.json` shows `prod-2026-12-01-1`. No new tag."

Test: `infra/tests/deploy-decision.test.ts:251` (the same test as "A tag in the field"). The test checks `commit: "b2b2b2b"` and `newTag: null` as literal values. It does not check the `/version.json` part of the Then. `existingTag: "prod-2026-12-01-1"` is the summary's value, not what `git describe` writes to `/version.json`. Seam 1 cannot see `/version.json`, so this part of the Then has no check. Either the closing manual check covers it, or the criterion should not be ticked against this test alone.

## Checked, no finding

- Rule 20, all four scenarios: `decidePromote` (`infra/deploy-decision/deploy-decision.ts:191`) returns the literal messages of the spec. Each test sets up the Given through `decidePromote` and checks the full result with `toEqual` and literal values. No tautological expected values.
- "The tag below" with the tag that Production runs deploys it, with no refusal (`deploy-decision.test.ts`, last test). The refusal "Production already runs ..." stays in `decideStagingsCommitPromote` only.
- Rule 16: a Rollback returns `newTag: null`, so `promote.yml` skips the "Create the Production Tag" and "Push the Production Tag" steps.
- Rule 13: a Rollback checks out the commit, runs `pnpm install --frozen-lockfile` and `pnpm deploy:prod` (which builds and runs the guard). The workflow has no second guard.
- Spec line 126: a Rollback still works when `/version.json` can't be read. A Rollback also skips the GitHub API read of the Staging deploys.
- Rule 14: the `concurrency` group `deploy-production` with `cancel-in-progress: false` gives the wait and the cancel of a pending run. The ticket leaves this to the manual check.
- Do not: no tag drop-down, no reuse of Staging files, no tag in a Rollback, no cancel of a running deploy.
- `docs/ci-cd.md` says how to do a Rollback. `docs/structure.md` changes the entries of the changed files. The diff adds no new file.
- Scope creep: none. The order that puts the text-field refusal first for "Staging's commit" is not in the spec, but it is a reasonable reading of rule 20. The docs describe it.
