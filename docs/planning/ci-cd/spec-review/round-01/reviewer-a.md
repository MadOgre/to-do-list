# Spec review: reviewer a

## Paraphrase

I would build three GitHub workflows, a ruleset JSON, a deploy decision module, a `deploy:prod` guard, OIDC Terraform in `infra/account/`, and docs.

- **PR checks.** `pr-checks.yml` runs six parallel jobs on each PR into `master`: `lint`, `typecheck`, `build`, `unit-tests` (`pnpm test`), `terraform` (`scripts/check-infra.js`) and `e2e`. A new push cancels the old runs. The `e2e` job has no AWS login, and it uploads `e2e-report` for 14 days only when it fails. Failing tests show as annotations.
- **Merge block.** A ruleset file in the repo requires a PR and the six checks. It also requires an up-to-date branch, allows only merge commits, and has no bypass. A doc gives the `gh api` command that applies it.
- **Staging deploy.** `deploy-staging.yml` runs on each push to `master`, in the `staging` environment. It runs `pnpm deploy:staging` with auto-approve, and it uses a concurrency group that doesn't cancel the running deploy. A job whose commit isn't the newest `origin/master` deploys nothing and passes.
- **Promote and Rollback.** `promote.yml` is a manual workflow with the choices "Staging's commit", "One release back" and "The tag below", plus a text field.
  - A decision module picks the commit and the tag, or refuses before AWS.
  - The job checks out the commit, installs, builds and runs `pnpm deploy:prod`. A Promote of an untagged commit creates a local UTC-dated tag before the deploy and pushes it after the deploy passes. A Rollback creates no tag.
- **Guard.** `pnpm deploy:prod` runs `git fetch origin master` first. It refuses on a dirty or untracked working folder, on a commit that isn't in `origin/master`, and on a failed fetch. Each refusal names its reason.
- **AWS login.** OIDC provider and two IAM roles in `infra/account/`. The workflows read `vars.AWS_ROLE_ARN`.
- **Docs.** `docs/ci-cd.md` and small updates to the other docs and to the project `CLAUDE.md`.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1-3 | All green | The PR can merge, with a merge commit. |
| 1-3 | One red check | The merge is blocked. |
| 1-3 | A check still runs | The merge is blocked until `e2e` finishes and passes. |
| 1-3 | A new push while the checks run | The `b2b2b2b` checks are cancelled and six new checks start on `c3c3c3c`. Merge is blocked until all six pass. |
| 1-3 | Behind `master` | The merge is blocked until the branch is updated. Then the six checks run again. The spec doesn't say whether GitHub's "Update branch" button is allowed. |
| 1-3 | Admin, red check | The merge is blocked, because the bypass list is empty. |
| 1-3 | Direct push | GitHub rejects the push, because a PR is required. |
| 4-7 | No infra change | `terraform` passes with "No changes in infra/". |
| 4-7 | Badly formatted infra | `terraform` fails (red), and the PR can't merge. |
| 4-7 | A failing unit test | An annotation on `api/tests/todos.test.ts` line 40. `unit-tests` is red. |
| 4-7 | A failing e2e test | An annotation for "creates a Todo". `e2e` is red. `e2e-report` is uploaded for 14 days. |
| 4-7 | All e2e tests pass | `e2e` is green, and no artifact is uploaded. |
| 4-7 | No AWS in e2e | No AWS login step and no role. The job uses DynamoDB Local and `tdl-e2e-todos`. |
| 8-10 | A merge | One Staging deploy starts for `c3c3c3c` and runs `pnpm deploy:staging` with no prompt. |
| 8-10 | Two merges close together | `c3c3c3c` waits until `b2b2b2b` finishes. It doesn't cancel `b2b2b2b`. Then it runs. |
| 8-10 | Three merges close together | `c3c3c3c` is cancelled, and `d4d4d4d` waits and then runs. |
| 8-10 | `terraform apply` fails | The run is red, GitHub emails, and nothing goes back. The upload doesn't run. |
| 8-10 | The upload fails | The run is red. Terraform is already applied, and nothing goes back. |
| 8-10 | Fix after a failure | The rerun uses `c3c3c3c`. If `c3c3c3c` is still the newest `master`, it deploys. Otherwise rule 21 makes it pass without a deploy. |
| 11 | The normal case | Promote deploys `c3c3c3c` and creates the tag. |
| 11 | A newer Staging deploy still runs | Promote deploys `c3c3c3c`. |
| 11 | The newest Staging deploy failed | Refuse before AWS. The message text isn't given. |
| 11 | No Staging deploy ever passed | Refuse before AWS. The message text isn't given. |
| 11 | Production already runs that commit | Refuse before AWS, and create no new tag. |
| 11 | Promote after a Rollback | Promote deploys `d4d4d4d` and creates no new tag. `prod-2026-12-03-2` stays the only tag. |
| 12, 20 | One back | Deploy the commit of the tag just before `prod-2026-12-03-1` (for example `prod-2026-12-02-1`), and create no tag. |
| 12, 20 | Two back | The commit of the tag before `prod-2026-12-02-1`. |
| 12, 20 | No earlier tag | Refuse before AWS. The message text isn't given. |
| 12, 20 | Production runs an untagged commit | The spec doesn't say. It could mean "the tag before `prod-2026-12-03-1`", or `prod-2026-12-03-1` itself. See F3. |
| 12, 20 | `/version.json` can't be read | "One release back" refuses. "Staging's commit" is open (Open Question 1). |
| 12, 20 | A tag in the field | Deploy that tag's commit, with no new tag. |
| 12, 20 | An unknown tag | Fail before AWS. |
| 12, 20 | An empty field | Fail before AWS. |
| 12, 20 | Text with another choice | Fail before AWS. |
| 13-16 | A successful Promote | Tag `prod-2026-12-03-1` is made on the runner, the deploy runs, and then the tag is pushed. |
| 13-16 | The second Promote of a day | Tag `prod-2026-12-03-2`. |
| 13-16 | The day changes | Tag `prod-2026-12-04-1`. |
| 13-16 | A failed Promote | The run is red, and no tag is pushed. |
| 13-16 | The tag push fails | The spec doesn't say. See F6. |
| 13-16 | A Rollback | Deploy the tag's commit with no new tag. |
| 13-16 | A second click while a deploy runs | The Rollback waits until the Promote finishes. |
| 13-16 | A third click while one waits | The waiting Rollback is cancelled, and the new Promote waits. |
| 17-19 | The button from a branch | The run fails before AWS. |
| 17-19 | A clean laptop deploy | The guard passes, and the deploy goes on. |
| 17-19 | Uncommitted changes | Refuse, naming the uncommitted changes. Nothing changes in AWS. |
| 17-19 | An untracked file | Refuse, naming the untracked file. |
| 17-19 | An unpushed commit | Refuse, naming that the commit isn't on `origin/master`. |
| 17-19 | A Production Tag on the laptop | The guard passes if the tagged commit is on `origin/master`. The detached HEAD is allowed. |
| 17-19 | No network | Refuse, naming the failed fetch. |
| 17-19 | Staging from a branch | The deploy runs with no guard. |
| 21 | Re-run of an old run | Nothing deploys, and the job passes. The summary names `d4d4d4d`. |
| 21 | Re-run of the newest run | The job deploys `c3c3c3c` normally. |

## Findings

### F1 - Blocker - Open Questions 1 to 5 are all unresolved

- **Where:** Open Questions 1 to 5.
- **Problem:** The spec has five open questions. Each is a behavior or control-flow choice that the builder must make, and each question gives two options.
  - Q1: "Staging's commit" when `/version.json` can't be read. Rule 11 and the rules 12 and 20 table disagree.
  - Q2: does a cancelled Staging deploy count for rule 11?
  - Q3: the `actions: read` permission, which Builder's Discretion contradicts.
  - Q4: the tag sort order.
  - Q5: where the seam tests run.
- **Why it matters:** Two builders pick different answers. They ship a different Promote when the file is down, and a different refusal after a cancelled deploy. They also order the tags differently, so "One release back" picks a different tag once a day has ten Promotes. The workflow might also fail on a 403 from the GitHub API.

### F2 - Major - Refusal and failure messages are not specified

- **Where:** Rules 11, 12, 20 and the seam 1 description in Testing Decisions.
- **Problem:** Seam 1 tests check "a refusal message" as a literal value. The spec gives no text for any refusal: newest Staging deploy failed, none passed, Production already runs the commit, no earlier tag, unknown tag, an empty field, text with another choice, an unreadable `/version.json`. Rule 18 says only "names the reason". The spec also doesn't say whether a refusal makes the run red, or whether it "passes" like rule 21.
- **Why it matters:** The builders ship different texts, so the tests can't check a literal value. They might also show a refusal as a red run in one build and as a green one in another.

### F3 - Blocker - What "One release back" does when Production's version is not a plain tag

- **Where:** Rule 12 and the "Production runs an untagged commit" case.
- **Problem:** `/version.json` holds the `git describe --tags --always --dirty` value. That value can be `prod-2026-12-03-1-2-ge5e5e5e`, a bare commit hash if no tag is reachable, or a value with `-dirty`. Rule 12 defines the target as the tag just before "the tag that `/version.json` shows". With an untagged commit, no such tag exists. The case has an empty Then, and no rule covers it. A laptop deploy of such a commit is the exact reason the spec gives for reading `/version.json`.
- **Why it matters:** One builder deploys the base tag `prod-2026-12-03-1`, which is one step back from the code that runs. Another deploys `prod-2026-12-02-1`. A third refuses. The spec also doesn't say how to map the `-g<hash>` value to a commit for the "Production already runs that commit" check in rule 11.

### F4 - Major - The Staging "skipped" deploy can't be told from a passed one

- **Where:** Rules 11 and 21, and seam 1.
- **Problem:** Rule 21 says a skipped deploy "passes" with a summary. Rule 11 says a skipped deploy "doesn't count" as the last successful one. Both end in a green run. The spec doesn't say how Promote tells them apart (a job output, a step name, a run title, or a conclusion). It also doesn't say how that signal enters the seam 1 facts as "the Staging deploy runs".
- **Why it matters:** If the builder can't tell them apart, Promote deploys a commit that never reached Staging. That breaks the point of rule 11.

### F5 - Major - Rule 11 refusal order and the cancelled-run case are open

- **Where:** Rule 11 and the table.
- **Problem:** Several refusal conditions can be true at once, for example "Production already runs that commit" together with "the newest finished Staging deploy failed". The spec gives no order. A cancelled Staging deploy (rule 9) also falls in neither "failed" nor "skipped", which is Open Question 2. A Staging deploy that never finished (queued or cancelled) is not defined as "finished" either.
- **Why it matters:** The builders show a different refusal message for the same input, and the literal test values differ.

### F6 - Major - The tag push fails after a deploy that passed

- **Where:** Rule 15, and the "The tag push fails" case.
- **Problem:** The case has an empty Then. Production already runs the code, and `/version.json` shows a tag that doesn't exist on GitHub. The spec doesn't say whether the run is red or green. It also doesn't say what the next Promote does: reuse the same number, because no remote tag exists, or fail.
- **Why it matters:** The builders ship a different run state. They also ship different recovery: one gets a duplicate tag name for a different commit, and invariant "at most one Production Tag per commit" can break.

### F7 - Major - The tests reference a section that doesn't exist, and a code claim is wrong

- **Where:** Testing Decisions ("Rules with no automated test") and Open Question 5.
- **Problem:** The spec says the manual checks are in "Verified another way", but the spec has no such section. Rules 1 to 3, 5 to 10, 14 and 17 therefore have no stated check. Open Question 5 also says that "the root package has no `test` script". The root `package.json` has `"test": "pnpm -r test"`. Option B ("a new root `test` script") conflicts with that existing script. Also, `pnpm -r` skips the workspace root by default, so code placed in the root isn't run.
- **Why it matters:** The builder can't tell which manual checks to pass. The builder also can't tell where the seam 1 and seam 2 tests go, so the `unit-tests` check may not run them.

### F8 - Major - "Up to date" and the PR checks interact with the update-branch flow

- **Where:** Rule 3, "Behind `master`" case.
- **Problem:** The Then isn't a value. The spec doesn't say what the PR shows after PR #15 merges. It also doesn't say whether the developer updates the branch in the web UI (which makes a merge commit and starts six new checks) or locally. Nor does it say whether the six checks must pass again on that new commit.
- **Why it matters:** The builder and the manual check can end up with different expectations of the flow, and the first-time doc may describe different steps.

### F9 - Major - Guard behavior on detached HEAD and older commits

- **Where:** Rule 18, "A Production Tag on the laptop" case.
- **Problem:** "The commit isn't part of `origin/master`" could mean an ancestor of `origin/master`, or equal to its tip. A tag checkout is a detached HEAD at an older commit, and the case has an empty Then. The spec also doesn't say whether ignored files (such as `frontend/dist` and `node_modules`) count as "untracked files". In CI, `pnpm build` runs before `pnpm deploy:prod`, so this decides whether Promote works at all.
- **Why it matters:** The builders ship a guard that refuses in one build and passes in another. If ignored files count, every Promote fails.
