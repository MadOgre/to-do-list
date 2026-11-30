# 08 - Rollback with "The tag below"

**Status:** done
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

- [x] **A tag in the field**: given "The tag below", text `prod-2026-12-01-1`; then Deploys `prod-2026-12-01-1`'s commit. No new tag.
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "The tag below" > deploys the commit of the Production Tag in the text field, and creates no new tag`
- [x] **An unknown tag**: given "The tag below", text `v1.0`; then Refused, before AWS: "v1.0 isn't a Production Tag."
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "The tag below" > refuses text that isn't a Production Tag`
- [x] **An empty field**: given "The tag below", empty text; then Refused, before AWS: "Type a Production Tag in the text field."
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "The tag below" > refuses an empty text field`
- [x] **Text with another choice**: given "Staging's commit", text `prod-2026-12-01-1`; then Refused, before AWS: "The text field is only for The tag below. Empty the field, or choose The tag below."
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "The tag below" > refuses text in the text field with "Staging's commit"`

### Rules 13 to 16: Production deploys and tags

- [x] **A Rollback**: given "The tag below", `prod-2026-12-01-1`; then Production runs that tag's commit. `/version.json` shows `prod-2026-12-01-1`. No new tag.
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "The tag below" > deploys the commit of the Production Tag in the text field, and creates no new tag`
- [x] **A second click while a deploy runs**: given A Promote runs, and you start a Rollback; then The Rollback shows "Waiting", and starts when the Promote ends.
- [x] **A third click while one waits**: given A Promote runs, a Rollback waits, and you start another Promote; then GitHub cancels the waiting Rollback. The new Promote waits, then runs.

"A second click while a deploy runs" and "A third click while one waits" have no automated test. Tick their boxes when the ticket's closing manual check lists their steps.

## Acceptance criteria

- [x] "The tag below" with the tag that Production already runs deploys that tag.
  Test: `infra/tests/deploy-decision.test.ts::A Rollback with "The tag below" > deploys the Production Tag that Production already runs, with no refusal`
- [x] Verified another way (rule 14): the closing manual check tries two Promote clicks.
- [x] The commit checks of the project's verification doc pass.
- [x] The structure doc lists each new file.

## Notes

Base: 4971b27bd2d6a3182c1e00c81e787a3d1597267e

Review (`reviews/08/`): blocking fixed: 0. Deferred: 0.

- Non-blocking Spec S1: the "A Rollback" test doesn't check that `/version.json` shows the tag. `bin/upload-frontend.sh` writes `/version.json` with `git describe`, outside seam 1. The test checks the tag's commit, `existingTag` and `newTag: null`. The closing manual check covers `/version.json`.
- Non-blocking Standards S1: the choice strings repeat in `readChoice`, `PromoteChoice` and a ternary.
- Non-blocking Standards S2: two string-based branches on the choice. The reviewer recommends to leave them.

Builder's choices: for "The tag below", `decide-promote.ts` passes `stagingDeploys: []` and doesn't call the GitHub API, so an API error can't block a Rollback. The tag text isn't trimmed, so a leading space gives the "isn't a Production Tag" refusal.

Manual check (closing check), after the setup of tickets 06 and 07:

1. Run Promote from `master` with "The tag below" and an existing Production Tag. See the summary lines "Choice: The tag below", "Commit: <the tag's commit>" and "Production Tag: <the tag>". See no new tag on GitHub. Open `https://todos.msemko.com/version.json`, and see that tag.
2. Run "The tag below" with `v1.0`. See the refusal "v1.0 isn't a Production Tag." before the AWS login.
3. Run "The tag below" with an empty field. See "Type a Production Tag in the text field."
4. Run "Staging's commit" with text in the field. See "The text field is only for The tag below. Empty the field, or choose The tag below."
5. Start a Promote. While it runs, start a Rollback, and see "Waiting". Then start another Promote, and see GitHub cancel the waiting Rollback. The new Promote waits, then runs.

For later tickets:

- `decidePromote({ choice, tagText, stagingDeploys, productionTags, productionVersion, now })` and the type `PromoteChoice` are in `infra/deploy-decision/deploy-decision.ts`. Any choice other than "The tag below" with text is refused. Without text, "Staging's commit" goes to `decideStagingsCommitPromote`.
- To add "One release back" (ticket 09): add it to `PromoteChoice`, to `readChoice` in `decide-promote.ts`, and to the `options` in `promote.yml`. Add its branch in `decidePromote`. "One release back" with text inherits the text-field refusal. Extend the `stagingDeploys` condition in `decide-promote.ts` if the choice doesn't need the Staging runs.
- `promote.yml` has the optional string input `tag` (default `""`), passed as `TAG_TEXT`.
