# 08 - Rollback with "The tag below"

**Status:** todo
**Blocked by:** 07
**Model:** opus
**Skills:** `tdd` for the test-first loop at seam 1
**Pattern:** `pnpm deploy:prod` (root `package.json`), with the guard: copy running the same script, with the same two Terraform variables as the Staging job. The guard runs inside the script. Don't copy a second guard into the workflow file. The deploy decision module: first of its kind, confirmed by the spec's Prior Art. Extend the module that the branch already has.

## What to build

The Promote form gets the choice "The tag below", and a text field under the drop-down. "The tag below" deploys the commit of the Production Tag in the text field. This is a Rollback: it creates no tag, and Staging doesn't change. Each Rollback checks out the commit, runs `pnpm install --frozen-lockfile` and `pnpm build`, and runs `pnpm deploy:prod`.

- The run fails before it reaches AWS for any text that isn't a Production Tag, for an empty field, and for text with another choice.
- The "Production already runs that commit" refusal belongs to "Staging's commit" only. "The tag below" deploys the tag that Production already runs, if the developer types it.
- One Production deploy runs at a time. A second click waits, and a third click while the second waits cancels the second.
- A refusal fails the run. Each refusal message is the literal text in the scenario's Then.
- The CI/CD doc says how to do a Rollback.

## Seam under test

Seam 1: the deploy decision module, driven through its exported functions. A test gives the module the choice, the text field and the Production Tags, and checks the result as literal values. The two click scenarios live in GitHub's `concurrency` group, so the developer checks them by hand.

## Do not

- Don't add a drop-down that lists every Production Tag. The workflow would have to push to `master`, and the ruleset blocks that.
- Don't reuse the files that the Staging deploy built. Each Rollback builds again, so one path works for every tag of any age.
- Don't create a tag in a Rollback.
- Don't cancel a running Production deploy.

## Testing acceptance criteria

### Rules 12 and 20: "One release back" and "The tag below"

- [ ] **A tag in the field**: given "The tag below", text `prod-2026-12-01-1`; then Deploys `prod-2026-12-01-1`'s commit. No new tag.
- [ ] **An unknown tag**: given "The tag below", text `v1.0`; then Refused, before AWS: "v1.0 isn't a Production Tag."
- [ ] **An empty field**: given "The tag below", empty text; then Refused, before AWS: "Type a Production Tag in the text field."
- [ ] **Text with another choice**: given "Staging's commit", text `prod-2026-12-01-1`; then Refused, before AWS: "The text field is only for The tag below. Empty the field, or choose The tag below."

### Rules 13 to 16: Production deploys and tags

- [ ] **A Rollback**: given "The tag below", `prod-2026-12-01-1`; then Production runs that tag's commit. `/version.json` shows `prod-2026-12-01-1`. No new tag.
- [ ] **A second click while a deploy runs**: given A Promote runs, and you start a Rollback; then The Rollback shows "Waiting", and starts when the Promote ends.
- [ ] **A third click while one waits**: given A Promote runs, a Rollback waits, and you start another Promote; then GitHub cancels the waiting Rollback. The new Promote waits, then runs.

"A second click while a deploy runs" and "A third click while one waits" have no automated test. Tick their boxes when the ticket's closing manual check lists their steps.

## Acceptance criteria

- [ ] "The tag below" with the tag that Production already runs deploys that tag.
- [ ] Verified another way (rule 14): the closing manual check tries two Promote clicks.
- [ ] The commit checks of the project's verification doc pass.
- [ ] The structure doc lists each new file.

## Notes

(Empty. `/forge:implement` adds notes here.)
