# 03 - The ruleset on `master`

**Status:** todo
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

- [ ] **All green**: given PR #14 from `feature/x`, up to date with `master`, all six checks pass; then The **Merge pull request** button works, and offers only "Create a merge commit".
- [ ] **One red check**: given PR #14, `e2e` fails, the other five pass; then The button is grey, with "Merging is blocked". The PR lists `e2e` as failed.
- [ ] **A check still runs**: given PR #14, five checks pass, `e2e` still runs; then The button is grey until `e2e` finishes and passes.
- [ ] **A new push while the checks run**: given PR #14, the checks for commit `b2b2b2b` run, and you push `c3c3c3c`; then GitHub cancels the runs for `b2b2b2b`, and starts six new checks for `c3c3c3c`. The merge waits for those six. Results for `b2b2b2b` no longer count, whether they passed, failed or were cancelled.
- [ ] **Behind `master`**: given PR #14 is green, then PR #15 merges into `master`; then PR #14 shows "This branch is out-of-date with the base branch" and an **Update branch** button. The merge stays blocked until the update's six checks pass.
- [ ] **Admin, red check**: given You, the repo admin, open PR #14 with a red `lint` check; then No bypass box shows, and `gh pr merge 14 --admin` fails.
- [ ] **Direct push**: given `git push origin master` with a new commit on `master`; then GitHub refuses the push, with an error that names the ruleset.

## Acceptance criteria

- [ ] Verified another way (rules 2 and 3): the closing manual check tries a PR with a red check and a direct push to `master`.
- [ ] The commit checks of the project's verification doc pass.
- [ ] The structure doc lists each new file.

## Notes

(Empty. `/forge:implement` adds notes here.)
