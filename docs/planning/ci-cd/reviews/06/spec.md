# Spec review: ticket 06 (Promote "Staging's commit")

Base for provenance: 38a6c8b. Diff: commit ea6cf9a.

## S1 | wrong | new | wrong behavior on a reachable input

Ticket: "Promote refuses ... in three cases: ... or Production already runs that commit."

`infra/deploy-decision/deploy-decision.ts:580-583`: the check finds a Production Tag whose *name* equals the `/version.json` value. Then it compares that tag's commit with the Staging commit. When Production runs an untagged commit, `/version.json` holds a `git describe` value such as `prod-2026-12-01-1-4-gc3c3c3c` (SPEC line 82), or a bare SHA. No tag name matches, so Promote deploys again instead of refusing. This case can happen:

- This ticket creates no Production Tag. After the first Promote of an untagged commit, a second click on the same Staging commit redeploys.
- After a laptop deploy, the same thing happens.

No test covers an untagged `/version.json`. The decision must also match the `-g<sha>` suffix, or the bare SHA, against the Staging commit.

## S2 | partial | new | -

Criterion "Promote after a Rollback": "Then Promote deploys `d4d4d4d`, and creates no new tag. `/version.json` shows `prod-2026-12-03-2`."

`infra/tests/deploy-decision.test.ts:670-681` checks `existingTag: "prod-2026-12-03-2"`. This check is a proxy for the `/version.json` part of the Then. At seam 1, the module can't show "creates no new tag": it has no tag-creating output. The `/version.json` value is left to the manual check. This is acceptable at seam 1, but the box is ticked for a Then that the test only partly checks.

## Checked, no finding

- The three refusals: their order and their literal messages. The test values are literals, not computed values.
- A cancelled or a skipped run is not counted (`decide-promote.ts:418-429`, and a test at `deploy-decision.test.ts:683`).
- The skip note for an unreadable `/version.json`.
- No tag is created. The job checks out `fetch-depth: 0`, then the detached commit, then runs `pnpm install --frozen-lockfile`. `pnpm deploy:prod` runs the guard and `pnpm build`.
- The job has the environment `production`, OIDC with `vars.AWS_ROLE_ARN`, a concurrency group with `cancel-in-progress: false`, a 30-minute timeout, the three job permissions, the run title, and the summary.
- The IAM role shares the Staging policy. Its trust policy accepts only `repo:MadOgre/to-do-list:environment:production`. The Staging role keeps its resource addresses, so Terraform doesn't recreate it.
- Setup step 2 of the doc adds `production`: master only, `AWS_ROLE_ARN`, and no required reviewer.
- The structure doc lists the new files.
- The "Deploy to Staging" step name in `deploy-staging.yml` supports the skipped-run detection. The step name is not scope creep.
