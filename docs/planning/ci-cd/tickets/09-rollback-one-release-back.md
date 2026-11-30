# 09 - Rollback with "One release back"

**Status:** todo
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

- [ ] **One back**: given `/version.json` shows `prod-2026-12-03-1`; then "One release back" deploys `prod-2026-12-02-1`.
- [ ] **Two back**: given After the case above, `/version.json` shows `prod-2026-12-02-1`; then "One release back" deploys `prod-2026-12-01-1`.
- [ ] **No earlier tag**: given `/version.json` shows `prod-2026-12-01-1`; then Refused, before AWS: "prod-2026-12-01-1 is the oldest Production Tag."
- [ ] **Production runs an untagged commit**: given `/version.json` shows `prod-2026-12-03-1-2-ge5e5e5e`, after a laptop deploy of `e5e5e5e`; then Refused, before AWS: "Production runs prod-2026-12-03-1-2-ge5e5e5e, which has no Production Tag. Choose The tag below."
- [ ] **`/version.json` can't be read**: given The site answers `503`, or the file isn't valid JSON; then Refused, before AWS: "Can't read https://todos.msemko.com/version.json." "Staging's commit" and "The tag below" still work.

## Acceptance criteria

- [ ] `prod-2026-12-03-10` sorts after `prod-2026-12-03-9`.
- [ ] A bare SHA in `/version.json` makes "One release back" refuse.
- [ ] The commit checks of the project's verification doc pass.
- [ ] The structure doc lists each new file.

## Notes

(Empty. `/forge:implement` adds notes here.)
