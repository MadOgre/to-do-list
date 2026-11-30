# 07 - Production Tags

**Status:** todo
**Blocked by:** 06
**Model:** opus
**Skills:** `tdd` for the test-first loop at seam 1
**Pattern:** `pnpm deploy:prod` (root `package.json`), with the guard: copy running the same script, with the same two Terraform variables as the Staging job. The guard runs inside the script. Don't copy a second guard into the workflow file. `bin/upload-frontend.sh`: copy nothing, because the script doesn't change. The deploy job checks out the full history with the tags (`fetch-depth: 0`). Don't copy a `version.json` written by the workflow itself. The deploy decision module: first of its kind, confirmed by the spec's Prior Art. Extend the module that the branch already has.

## What to build

Each Promote of a commit with no Production Tag puts the next Production Tag on that commit. The workflow creates the tag on the runner before `pnpm deploy:prod`, so `/version.json` shows the new tag. The workflow pushes the tag only after the deploy passes. A failed Promote pushes no tag.

- The tag's name is `prod-<date>-<number>`, such as `prod-2026-12-01-1`. The date is the UTC date. The number counts the Promotes of that day, from 1.
- A Promote of a commit that already has a Production Tag creates no new tag.
- When the tag push fails after a deploy that passed, the run is red. The summary says that Production runs the commit with no pushed tag, and gives the `git tag` and `git push` commands to fix the tag by hand.
- Follow the spec's Builder's Discretion for the tag: an annotated tag, with the message "Promoted by run `<run number>`: `<run URL>`", made as `github-actions[bot]`. The run's summary shows the tag.
- The CI/CD doc says how the Promote workflow makes a Production Tag, and how to fix a failed tag push.

## Seam under test

Seam 1: the deploy decision module, driven through its exported functions. A test gives the module the Production Tags and the UTC date, and checks the tag's name as a literal value. The tag push and the failed deploy happen in the workflow, so the developer checks "A failed Promote" and "The tag push fails" by hand.

## Do not

- Don't let a tag start a deploy. The tag is only a record.
- Don't push the tag before the deploy passes.
- Don't put a second tag on a commit that already has one. One commit has at most one Production Tag, so `git describe` has one name for each commit.
- Don't use the developer's local time zone for the date.
- Don't add release notes or a changelog. They are out of scope.

## Testing acceptance criteria

### Rules 13 to 16: Production deploys and tags

- [ ] **A successful Promote**: given 3 December, no Production Tag yet that day. Promote deploys `c3c3c3c`; then The tag `prod-2026-12-03-1` lands on `c3c3c3c`. `https://todos.msemko.com/version.json` shows `prod-2026-12-03-1`.
- [ ] **The second Promote of a day**: given `prod-2026-12-03-1` exists. Promote deploys `d4d4d4d` the same day; then The tag is `prod-2026-12-03-2`.
- [ ] **The day changes**: given Promote runs at 23:30 on 3 December in your time zone, which is 04:30 on 4 December in UTC; then The tag uses the UTC date: `prod-2026-12-04-1`.
- [ ] **A failed Promote**: given Promote of `d4d4d4d` fails during `terraform apply`; then The run is red, and GitHub emails you. No tag. Production's `/version.json` still shows the old value, because the upload never ran.
- [ ] **The tag push fails**: given The deploy of `d4d4d4d` passes, then `git push` of the tag fails; then The run is red, and the summary says that Production runs `d4d4d4d` with no pushed tag. `/version.json` already shows `prod-2026-12-03-2`. The summary gives the `git tag` and `git push` commands to fix the tag by hand.

"A failed Promote" and "The tag push fails" have no automated test. Tick their boxes when the ticket's closing manual check lists their steps.

## Acceptance criteria

- [ ] Verified another way (rule 15): the closing manual check covers a Promote that creates a tag. The check looks at `/version.json` on the Production site and at the tag on GitHub.
- [ ] The commit checks of the project's verification doc pass.
- [ ] The structure doc lists each new file.

## Notes

(Empty. `/forge:implement` adds notes here.)
