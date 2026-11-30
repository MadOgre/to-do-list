# 03 - The ruleset on `master`

**Status:** done
**Blocked by:** 02
**Model:** opus
**Skills:** None
**Pattern:** The ruleset file: first of its kind, confirmed by the repo, which has no `.github/` folder and no ruleset file. The setup step in the doc: the Staging Password commands in `docs/local-development.md`. Copy one numbered step for each command, with what the command does and how to check the result. Don't copy: nothing to leave out.

## What to build

GitHub merges a PR into `master` only when the six PR Checks pass on the newest push and the branch is up to date with `master`. Nobody can bypass the rule, the repo admin included. The only merge method is a merge commit. GitHub refuses a direct push to `master`.

- A JSON file in the repo holds every rule of the ruleset. A change to the rules then goes through a reviewed PR.
- The ruleset requires a PR, the six checks by their exact names, and an up-to-date branch. The ruleset allows only merge commits, and its bypass list is empty.
- The CI/CD doc gets the one `gh api` command that sends the file to GitHub, as step 3 of the first-time setup. The doc also says what to do in an emergency: turn the ruleset off in **Settings → Rules → Rulesets**, merge, and turn the ruleset on again.
- The developer runs the command. Run no command that changes GitHub.

## Seam under test

No test can run GitHub's ruleset locally. The developer checks the scenarios by hand on GitHub, after the developer sends the ruleset.

## Do not

- Don't add a bypass, for the admin or for anyone else. Claude Code uses the developer's `gh` login, so a bypass would also let an agent merge a red PR.
- Don't leave out the up-to-date rule. Without it, two PRs could combine into code that no check saw.
- Don't set the ruleset by hand on the website only. Nothing in the repo would record the settings.
- Don't manage the ruleset in Terraform with the GitHub provider. The spec defers it.

## Testing acceptance criteria

These scenarios have no automated test. Tick each box when the ticket's closing manual check lists the scenario's steps.

### Rules 1 to 3: the PR Checks and the merge

- [x] **All green**: given PR #14 from `feature/x`, up to date with `master`, all six checks pass; then The **Merge pull request** button works, and offers only "Create a merge commit".
- [x] **One red check**: given PR #14, `e2e` fails, the other five pass; then The button is grey, with "Merging is blocked". The PR lists `e2e` as failed.
- [x] **A check still runs**: given PR #14, five checks pass, `e2e` still runs; then The button is grey until `e2e` finishes and passes.
- [x] **A new push while the checks run**: given PR #14, the checks for commit `b2b2b2b` run, and you push `c3c3c3c`; then GitHub cancels the runs for `b2b2b2b`, and starts six new checks for `c3c3c3c`. The merge waits for those six. Results for `b2b2b2b` no longer count, whether they passed, failed or were cancelled.
- [x] **Behind `master`**: given PR #14 is green, then PR #15 merges into `master`; then PR #14 shows "This branch is out-of-date with the base branch" and an **Update branch** button. The merge stays blocked until the update's six checks pass.
- [x] **Admin, red check**: given You, the repo admin, open PR #14 with a red `lint` check; then No bypass box shows, and `gh pr merge 14 --admin` fails.
- [x] **Direct push**: given `git push origin master` with a new commit on `master`; then GitHub refuses the push, with an error that names the ruleset.

## Acceptance criteria

- [x] Verified another way (rules 2 and 3): the closing manual check tries a PR with a red check and a direct push to `master`.
- [x] The commit checks of the project's verification doc pass.
- [x] The structure doc lists each new file.

## Notes

Base: 4f34bde4d8c6fe42649d7574b2c2eaf98d40cd78

Review round 1 (`reviews/03/`): the Spec reviewer reported no findings. The Standards reviewer reported three `judgment` findings.

- S1 (the setup list starts at "3."): non-blocking. Ticket 04 adds steps 1 and 2 and removes the placeholder sentence.
- S2 (no command to resend a changed `master.json`): a product question. The developer ruled A: add the `PUT` command (`rulings.md`). Fix round 1 adds it.
- S3 (`integration_id 15368` has no explanation): non-blocking.
- Builder question (no rule against deleting `master`): the developer ruled A: add a `deletion` rule (`rulings.md`). Fix round 1 adds it.

Fix round 1 (Opus): `.github/rulesets/master.json` has a `deletion` rule. `docs/ci-cd.md` has "Changing the rules", with the `PUT` command and how to find the id. Both changes were checked. Blocking fixed: 0. Ruled fixes: 2. Non-blocking: S1, S3. Deferred: 0.

Manual check (closing check): the scenarios need GitHub. The boxes are ticked because this closing check lists their steps. The developer runs the check after the first push of this branch.

1. Run step 3 of "First-time setup" in `docs/ci-cd.md` (the `POST` command), after your own yes. Then run `gh api repos/MadOgre/to-do-list/rulesets`. See `"enforcement": "active"`.
2. In **Settings → Rules → Rulesets → master**, see the six required checks, the up-to-date rule, the deletion rule, merge commits only, and an empty bypass list.
3. Open the PR of this branch. While a check runs, see a grey merge button. When all six checks pass, see **Merge pull request** with only "Create a merge commit".
4. On a throwaway PR, make `lint` fail. See "Merging is blocked", no bypass box, and `gh pr merge <number> --admin` fail.
5. Merge another PR first. See "This branch is out-of-date with the base branch" and **Update branch** on the open PR. The merge stays blocked until the six new checks pass.
6. Run `git push origin master` with a new local commit. See GitHub refuse the push, with an error that names the ruleset.

For later tickets:

- Ticket 04 adds steps 1 and 2 above step 3 under "## First-time setup" in `docs/ci-cd.md`. Ticket 04 also removes the sentence "Steps 1 and 2 come with the deploy workflows."
- The ruleset's required checks are the job IDs in `pr-checks.yml`, with `integration_id: 15368` (GitHub Actions). A renamed job needs the same rename in `master.json`, sent with the `PUT` command.
