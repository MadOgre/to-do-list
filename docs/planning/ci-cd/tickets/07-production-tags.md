# 07 - Production Tags

**Status:** done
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

- [x] **A successful Promote**: given 3 December, no Production Tag yet that day. Promote deploys `c3c3c3c`; then The tag `prod-2026-12-03-1` lands on `c3c3c3c`. `https://todos.msemko.com/version.json` shows `prod-2026-12-03-1`.
  Test: `infra/tests/deploy-decision.test.ts::the Production Tag of a Promote > puts the first Production Tag of the day on a commit with no Production Tag`
- [x] **The second Promote of a day**: given `prod-2026-12-03-1` exists. Promote deploys `d4d4d4d` the same day; then The tag is `prod-2026-12-03-2`.
  Test: `infra/tests/deploy-decision.test.ts::the Production Tag of a Promote > numbers the second Promote of a day 2`
- [x] **The day changes**: given Promote runs at 23:30 on 3 December in your time zone, which is 04:30 on 4 December in UTC; then The tag uses the UTC date: `prod-2026-12-04-1`.
  Test: `infra/tests/deploy-decision.test.ts::the Production Tag of a Promote > dates the Production Tag by the UTC date, when the local date is still the day before`
- [x] **A failed Promote**: given Promote of `d4d4d4d` fails during `terraform apply`; then The run is red, and GitHub emails you. No tag. Production's `/version.json` still shows the old value, because the upload never ran.
- [x] **The tag push fails**: given The deploy of `d4d4d4d` passes, then `git push` of the tag fails; then The run is red, and the summary says that Production runs `d4d4d4d` with no pushed tag. `/version.json` already shows `prod-2026-12-03-2`. The summary gives the `git tag` and `git push` commands to fix the tag by hand.

"A failed Promote" and "The tag push fails" have no automated test. Tick their boxes when the ticket's closing manual check lists their steps.

## Acceptance criteria

- [x] Verified another way (rule 15): the closing manual check covers a Promote that creates a tag. The check looks at `/version.json` on the Production site and at the tag on GitHub.
- [x] The commit checks of the project's verification doc pass.
- [x] The structure doc lists each new file.

## Notes

Base: 463f5c9134a1b9936a869e10839d38208a989022

Review (`reviews/07/`): the Spec reviewer reported no findings. The Standards reviewer reported two `judgment` findings. Blocking fixed: 0. Deferred: 0.

- Non-blocking S1: a nested template literal inside a `??` fallback in `decide-promote.ts:140`.
- Non-blocking S2: `now: new Date("2026-12-03T15:00:00Z")` repeats in 12 tests.
- Non-blocking note from the Spec reviewer: a hand-made tag such as `prod-2026-12-03-x` makes the next number `NaN`. Only the workflow makes these tags.
- Product question: after a failed tag push, a second Promote of the same commit deploys again with the next number. The developer ruled A: keep the behavior, and rely on the fix steps in `docs/ci-cd.md` (`rulings.md`).

Manual check (closing check), after ticket 06's setup:

1. Run Promote from `master` with "Staging's commit", on a commit with no Production Tag. See the summary line "Production Tag: prod-<UTC date>-1 (new, pushed after the deploy passes)".
2. Open `https://todos.msemko.com/version.json`. See that tag.
3. On GitHub, open the tags list. See the annotated tag by `github-actions[bot]`, with the message "Promoted by run N: <run URL>".
4. For "A failed Promote": when a Promote fails during `terraform apply`, see a red run, no pushed tag, and the old `/version.json` value.
5. For "The tag push fails": when a tag push fails, see a red run. See the summary say that Production runs the commit with no pushed tag, with the `git tag` and `git push` commands. Making the push fail on purpose needs a change on GitHub, so do it only if you choose to.

For later tickets:

- `decideStagingsCommitPromote` takes `now: Date`. `newTag` is `string | null`: `prod-<UTC date>-<highest number of that day + 1>` for a commit with no tag, `null` otherwise.
- `decide-promote.ts` writes the output `new_tag`, empty when no tag is due. `promote.yml` creates the tag before `pnpm deploy:prod` only when `new_tag` isn't empty, and pushes it after the deploy passes.
- A Rollback creates no tag. The decisions of tickets 08 and 09 return `newTag: null`, so `new_tag` stays empty.
