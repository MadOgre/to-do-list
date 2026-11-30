# Spec review: ticket 07, Production Tags

Base: 38a6c8b. Rulings: none apply to ticket 07.

## Findings

None.

## What was checked

- **Name and UTC date** (ticket "What to build", spec rule 15, spec line 260): `nextProductionTag` in `infra/deploy-decision/deploy-decision.ts:87` uses `toISOString()` (UTC), and the highest number of the day plus 1, compared as numbers (spec line 136).
- **No second tag** (ticket "Do not"): `newTag` is null when the commit has a tag (`deploy-decision.ts:132`). The workflow skips both tag steps on an empty `new_tag` (`.github/workflows/promote.yml:54`, `:81`).
- **Tag before the deploy, push after** (rule 15): the tag is created after `git checkout` and before `pnpm deploy:prod` (`promote.yml:53-60`). The push step comes after the deploy step, and runs only on success (`promote.yml:80`).
- **Tag push fails**: the step writes the summary with the short commit, the note on `/version.json`, the `git tag -a` and `git push` commands, then exits 1 (`promote.yml:83-95`).
- **Builder's Discretion** (spec line 347): annotated tag, message "Promoted by run N: URL", as `github-actions[bot]` (`promote.yml:35`, `:56-57`). The decision step's summary shows the new tag (`decide-promote.ts:140`).
- **Doc**: `docs/ci-cd.md` describes how the tag is made and how to fix a failed push. The project `CLAUDE.md` already lists a push of a Production Tag, as the doc says.
- **Structure doc**: no new files. The changed entries are updated.

## Scenario tests

All three ticked criteria name tests that exist (`infra/tests/deploy-decision.test.ts:314`, `:331`, `:348`). Each test builds the Given through the decision module's exported function, the agreed seam, and checks literal names: `prod-2026-12-03-1`, `prod-2026-12-03-2`, `prod-2026-12-04-1`. The UTC test uses `2026-12-03T23:30:00-05:00`, which matches the criterion. No test computes its expected value the way the code does. The `/version.json` part of "A successful Promote" is left to the closing manual check, as the ticket's seam section says.

## Note (not a finding)

`nextProductionTag` reads any `prod-<date>-*` tag. A hand-made tag with a suffix that isn't a number (`prod-2026-12-03-x`) gives `NaN`, and the new name becomes `prod-2026-12-03-NaN`. No spec rule covers malformed tags, so this note isn't a finding.
