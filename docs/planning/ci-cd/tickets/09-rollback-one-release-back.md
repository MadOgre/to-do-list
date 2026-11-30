# 09 - Rollback with "One release back"

**Status:** done
**Blocked by:** 08
**Model:** opus
**Skills:** `tdd` for the test-first loop at seam 1
**Pattern:** `pnpm deploy:prod` (root `package.json`), with the guard: copy running the same script, with the same two Terraform variables as the Staging job. The guard runs inside the script. Don't copy a second guard into the workflow file. The deploy decision module: first of its kind, confirmed by the spec's Prior Art. Extend the module that the branch already has.

## What to build

The Promote form gets the choice "One release back". The workflow reads what Production runs from `https://todos.msemko.com/version.json`, and deploys the Production Tag just before that tag. Repeated clicks walk back one release at a time. The Rollback creates no tag.

- "One release back" sorts the Production Tags by the date, then by the number as a number. `prod-2026-12-03-10` comes after `prod-2026-12-03-9`.
- "One release back" refuses before AWS in three cases. The first case is a `/version.json` value that isn't a Production Tag. Examples are a tag with a distance and a short SHA, and a bare SHA. The other two cases are no earlier Production Tag, and a `/version.json` that can't be read.
- When `/version.json` can't be read, "Staging's commit" and "The tag below" still work.
- A refusal fails the run. Each refusal message is the literal text in the scenario's Then.
- The CI/CD doc adds "One release back" to how to do a Rollback.

## Seam under test

Seam 1: the deploy decision module, driven through its exported functions. A test gives the module the choice, the `/version.json` value (or a failed read) and the Production Tags, and checks the result as literal values.

## Do not

- Don't learn what Production runs from GitHub's run history. `/version.json` also sees a laptop deploy.
- Don't sort the tags as plain text.
- Don't create a tag in a Rollback.

## Testing acceptance criteria

### Rules 12 and 20: "One release back" and "The tag below"

- [x] **One back**: given `/version.json` shows `prod-2026-12-03-1`; then "One release back" deploys `prod-2026-12-02-1`.
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "One release back" > deploys the Production Tag just before the one that Production runs, and creates no new tag`
- [x] **Two back**: given After the case above, `/version.json` shows `prod-2026-12-02-1`; then "One release back" deploys `prod-2026-12-01-1`.
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "One release back" > walks back a second release when Production already runs the release before`
- [x] **No earlier tag**: given `/version.json` shows `prod-2026-12-01-1`; then Refused, before AWS: "prod-2026-12-01-1 is the oldest Production Tag."
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "One release back" > refuses when Production runs the oldest Production Tag`
- [x] **Production runs an untagged commit**: given `/version.json` shows `prod-2026-12-03-1-2-ge5e5e5e`, after a laptop deploy of `e5e5e5e`; then Refused, before AWS: "Production runs prod-2026-12-03-1-2-ge5e5e5e, which has no Production Tag. Choose The tag below."
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "One release back" > refuses when Production runs an untagged commit after a laptop deploy`
- [x] **`/version.json` can't be read**: given The site answers `503`, or the file isn't valid JSON; then Refused, before AWS: "Can't read https://todos.msemko.com/version.json." "Staging's commit" and "The tag below" still work.
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "One release back" > refuses when Production's version.json can't be read`

## Acceptance criteria

- [x] `prod-2026-12-03-10` sorts after `prod-2026-12-03-9`.
- [x] A bare SHA in `/version.json` makes "One release back" refuse.
- [x] The commit checks of the project's verification doc pass.
- [x] The structure doc lists each new file.

## Notes

Base: 883250f3bb5a54fb921c41aa05a86b12e5aa23d1

Review round 1 (`reviews/09/`): the Spec reviewer reported no findings.

- Standards S1 (`judgment`, with a severity class: a stray `prod-*` tag sorts as the oldest, so "One release back" could deploy it): a product question. The developer ruled A: Promote ignores a tag that doesn't match `prod-YYYY-MM-DD-N` (`rulings.md`). Fix round 1 makes the change. This also settles ticket 07's `NaN` note.
- Standards S2 (`judgment`: the tag format is built at line 88 and parsed at line 158): non-blocking. Fix round 1 may share one pattern, if that is the simplest way to apply the ruling.

Fix round 1 (Opus): `decidePromote` filters the tags through one pattern, `productionTagName`, before every choice. `releaseOf` parses with the same pattern, which also covers S2. Three new tests cover a stray tag in the numbering, "The tag below" and "One release back". The fix was checked: 70 infra tests pass. Ruled fixes: 1. Non-blocking: 0 left. Deferred: 0.

Manual check (closing check), after the setup of tickets 06 to 08:

1. With Production on a Production Tag that has an earlier one, run Promote from `master` with "One release back" and an empty text field. See the summary name the tag before it, and no new tag on GitHub. Open `https://todos.msemko.com/version.json`, and see that earlier tag.
2. Run "One release back" again. See it go back one more tag.
3. Run it while Production runs the oldest tag. See "<tag> is the oldest Production Tag." before the AWS login.
4. After a laptop deploy of a commit with no Production Tag, run it. See "Production runs <value>, which has no Production Tag. Choose The tag below."

For later work: the filter is in `decidePromote` only. The exported `decideStagingsCommitPromote` gets unfiltered tags when a test calls it directly. Production code reaches it only through `decidePromote`.
